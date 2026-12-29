import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useServiceContacts } from "@/hooks/useServiceContacts";
import { serviceContactLink } from "@/lib/serviceContacts";
import { ArrowLeft, ExternalLink, Headphones, Phone, ShieldCheck } from "@/lib/icons";

interface ForgotPasswordFlowProps {
  onBack: () => void;
}

const ForgotPasswordFlow = ({ onBack }: ForgotPasswordFlowProps) => {
  const [phone, setPhone] = useState("");
  const { data: contacts = [], isPending } = useServiceContacts();
  const digits = phone.replace(/\D/g, "");
  const message = `Halo Admin BWOO, saya perlu bantuan reset password untuk akun dengan nomor ${digits || "[nomor akun]"}. Mohon verifikasi identitas saya. Saya tidak mengirim password atau OTP melalui pesan ini.`;

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Kembali
      </button>

      <div className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Headphones className="h-6 w-6" />
        </span>
        <h3 className="mt-3 text-lg font-semibold text-foreground">Pulihkan dengan admin</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Demi keamanan, penggantian password dilakukan admin setelah memastikan identitas pemilik akun.
        </p>
      </div>

      <div className="rounded-2xl border border-primary/20 bg-secondary/60 p-3">
        <div className="flex gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Jangan kirim password, OTP, atau PIN kepada siapa pun. Admin hanya perlu memverifikasi identitas dan nomor akun.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="forgot-phone" className="flex items-center gap-1.5 text-xs">
          <Phone className="h-3.5 w-3.5" /> Nomor akun
        </Label>
        <Input
          id="forgot-phone"
          type="tel"
          inputMode="tel"
          placeholder="08123456789"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className="bg-muted/50"
        />
      </div>

      <div className="space-y-2">
        {isPending ? (
          <p className="text-center text-xs text-muted-foreground">Memuat kanal layanan...</p>
        ) : contacts.length > 0 ? (
          contacts.map((contact) => (
            <a
              key={contact.id}
              href={`${serviceContactLink(contact.phone)}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl bg-primary px-4 py-3 text-primary-foreground"
            >
              <span>
                <span className="block text-sm font-semibold">Hubungi {contact.label}</span>
                <span className="mt-0.5 block text-[11px] text-primary-foreground/75">Kirim nomor akun, bukan password atau OTP</span>
              </span>
              <ExternalLink className="h-4 w-4 shrink-0" />
            </a>
          ))
        ) : (
          <Button asChild className="w-full" size="lg">
            <Link to="/contact">Buka Hubungi Kami</Link>
          </Button>
        )}
      </div>

      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        Admin dapat mengganti password melalui <strong>Admin → Pengguna → Reset Password</strong> setelah verifikasi.
      </p>
    </div>
  );
};

export default ForgotPasswordFlow;
