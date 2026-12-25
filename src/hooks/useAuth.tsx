import { useState, useEffect, useCallback, useRef, createContext, useContext, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { createSingleFlight } from '@/lib/singleFlight';

interface Profile {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  balance: number;
  total_income: number;
  total_recharge: number;
  total_withdraw: number;
  team_income: number;
  rabat_income: number;
  vip_level: number;
  referral_code: string | null;
  referred_by: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signUp: (phone: string, password: string, name?: string, referralCode?: string, email?: string) => Promise<{ error: Error | null; userId?: string }>;
  signIn: (identifier: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const accountRequests = useRef(createSingleFlight());
  const currentUserId = useRef<string | null>(null);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    // Self-heal: kalau profil belum ada (mis. akun lama), buat otomatis
    if (!data) {
      const { error: rpcError } = await supabase.rpc('ensure_my_profile', {});
      if (rpcError) {
        console.error('Error ensuring profile:', rpcError);
        return null;
      }
      const { data: created } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      return created;
    }
    return data;
  };


  const checkAdminRole = async (userId: string) => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();

    if (error) {
      console.error('Error checking admin role:', error);
      return false;
    }
    return !!data;
  };

  const loadAccount = useCallback((userId: string) => accountRequests.current(userId, async () => {
    const [profileData, adminStatus] = await Promise.all([fetchProfile(userId), checkAdminRole(userId)]);
    return { profileData, adminStatus };
  }), []);

  const userId = user?.id;
  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    const { profileData, adminStatus } = await loadAccount(userId);
    if (currentUserId.current !== userId) return;
    setProfile(profileData);
    setIsAdmin(adminStatus);
  }, [userId, loadAccount]);

  useEffect(() => {
    let disposed = false;
    let receivedAuthEvent = false;
    const applySession = (nextSession: Session | null, forceRefresh = false) => {
      if (disposed) return;
      const nextId = nextSession?.user.id ?? null;
      const changed = currentUserId.current !== nextId;
      currentUserId.current = nextId;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (!nextId) {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      // Token renewal does not require reading profile and role again.
      if (!changed && !forceRefresh) return;
      if (changed) {
        setProfile(null);
        setIsAdmin(false);
        setLoading(true);
      }
      setTimeout(() => {
        if (disposed || currentUserId.current !== nextId) return;
        void loadAccount(nextId).then(({ profileData, adminStatus }) => {
          if (disposed || currentUserId.current !== nextId) return;
          setProfile(profileData);
          setIsAdmin(adminStatus);
          setLoading(false);
        }).catch((error) => {
          if (disposed || currentUserId.current !== nextId) return;
          console.error('Error loading account:', error);
          setIsAdmin(false);
          setLoading(false);
        });
      }, 0);
    };
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        receivedAuthEvent = true;
        applySession(session, event === 'USER_UPDATED');
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!receivedAuthEvent) applySession(session);
    }).catch((error) => {
      console.error('Error loading session:', error);
      if (!receivedAuthEvent) applySession(null);
    });

    return () => { disposed = true; subscription.unsubscribe(); };
  }, [loadAccount]);

  const signUp = async (phone: string, password: string, name?: string, referralCode?: string, email?: string) => {
    const redirectUrl = `${window.location.origin}/`;
    // Generate dummy email from phone if no email provided
    const authEmail = email && email.trim() ? email : `${phone.replace(/[^0-9]/g, '')}@wa.investpro.id`;
    
    const { data: signUpData, error } = await supabase.auth.signUp({
      email: authEmail,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          name: name || phone,
          phone: phone,
          referred_by: referralCode || '',
        }
      }
    });

    if (error) {
      return { error };
    }

    const newUserId = signUpData.user?.id;

    // Pastikan profil, role, dan tiket sambutan terbentuk untuk user baru
    const { error: ensureError } = await supabase.rpc('ensure_my_profile', {
      _name: name || phone,
      _phone: phone,
      _referred_by: referralCode || '',
    });
    if (ensureError) console.error('Error ensuring profile:', ensureError);

    if (newUserId) {
      const profileData = await fetchProfile(newUserId);
      setProfile(profileData);
    }

    return { error: null, userId: newUserId };
  };

  const signIn = async (identifier: string, password: string) => {
    const isPhone = /^[0-9+]/.test(identifier) && !identifier.includes('@');
    
    if (isPhone) {
      // Use edge function to login by phone (bypasses RLS for profile lookup)
      const { data, error: fnError } = await supabase.functions.invoke('login-by-phone', {
        body: { phone: identifier, password },
      });

      if (fnError || !data?.success) {
        return { error: new Error(data?.error || fnError?.message || 'Login gagal') };
      }

      // Set the session from the edge function response
      if (data.session) {
        const { error: setError } = await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        if (setError) return { error: setError };
      }

      return { error: null };
    }
    
    // Direct email login
    const { error } = await supabase.auth.signInWithPassword({
      email: identifier,
      password,
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      isAdmin,
      loading,
      signUp,
      signIn,
      signOut,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to access auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
