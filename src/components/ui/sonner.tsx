import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="top-center"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-none group-[.toaster]:border-l-4 group-[.toaster]:border-l-primary group-[.toaster]:bg-card/95 group-[.toaster]:text-foreground group-[.toaster]:border-border/70 group-[.toaster]:backdrop-blur-sm group-[.toaster]:shadow-[0_8px_24px_-16px_hsl(var(--foreground)/0.45)]",
          title: "group-[.toast]:text-xs group-[.toast]:font-semibold",
          description: "group-[.toast]:text-[10px] group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:rounded-none group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:rounded-none group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          error: "group-[.toaster]:border-l-destructive",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
