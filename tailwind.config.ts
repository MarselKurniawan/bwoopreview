import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: { center: true, padding: "2rem", screens: { "2xl": "1400px" } },
    extend: {
      fontFamily: {
        heading: ['"Fixo Arabic"', '"Manrope Variable"', 'Manrope', 'ui-sans-serif', 'system-ui'],
        body: ['"Fixo Arabic"', '"Manrope Variable"', 'ui-sans-serif', 'system-ui'],
        sans: ['"Fixo Arabic"', '"Manrope Variable"', 'ui-sans-serif', 'system-ui'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        "photo-scrim": "hsl(var(--photo-scrim))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))", glow: "hsl(var(--primary-glow))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        success: { DEFAULT: "hsl(var(--success))", foreground: "hsl(var(--success-foreground))", light: "hsl(var(--success-light))" },
        warning: { DEFAULT: "hsl(var(--warning))", foreground: "hsl(var(--warning-foreground))" },
        vip: { gold: "hsl(var(--vip-gold))", glow: "hsl(var(--vip-gold-glow))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
      },
      boxShadow: {
        elegant: "var(--shadow-elegant)", card: "var(--shadow-card)", glow: "var(--shadow-glow)",
        "gold-glow": "var(--shadow-gold-glow)", "success-glow": "var(--shadow-success-glow)", "accent-glow": "var(--shadow-accent-glow)",
      },
      backgroundImage: {
        "gradient-primary": "var(--gradient-primary)", "gradient-gold": "var(--gradient-gold)",
        "gradient-success": "var(--gradient-success)", "gradient-accent": "var(--gradient-accent)",
        "gradient-background": "var(--gradient-background)", "gradient-night": "var(--gradient-night)", "gradient-ink": "var(--gradient-ink)", "gradient-card": "var(--gradient-card)",
      },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 4px)", sm: "calc(var(--radius) - 8px)" },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
        "shimmer": { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "shimmer": "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
