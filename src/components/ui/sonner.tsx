import { useTheme } from "next-themes";
import "@fontsource-variable/rubik";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position="bottom-center"
      offset={96}
      className="toaster notification-blue group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-3xl group-[.toaster]:p-5 group-[.toaster]:bg-card/95 group-[.toaster]:text-foreground group-[.toaster]:border-border/70 group-[.toaster]:backdrop-blur-sm group-[.toaster]:shadow-[0_8px_24px_-16px_hsl(var(--foreground)/0.45)]",
          title: "group-[.toast]:text-xs group-[.toast]:font-semibold",
          description: "group-[.toast]:text-[10px] group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:rounded-xl group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:rounded-xl group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          error: "group-[.toaster]:border-primary group-[.toaster]:text-primary",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
