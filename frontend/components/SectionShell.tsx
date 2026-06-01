/**
 * SectionShell — shell comun pentru paginile non-Overview.
 *
 * Header consistent + zonă de conținut. Folosit de /flux-tehnologic,
 * /fluxuri-geografice, /tendinte, /metodologie, /despre-date.
 */
export function SectionShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen md:pl-56">
      <div className="max-w-[1600px] mx-auto px-6 md:px-10 py-10">
        <header className="border-b border-rule pb-6 mb-10">
          <h1 className="font-sans text-2xl font-medium tracking-tight text-foreground mb-2">
            {title}
          </h1>
          <p className="font-sans text-sm text-muted max-w-3xl leading-relaxed">
            {description}
          </p>
        </header>

        {children ?? <ComingSoonPanel />}
      </div>
    </div>
  );
}

function ComingSoonPanel() {
  return (
    <div className="border border-dashed border-rule rounded-lg p-12 text-center">
      <p className="font-sans text-sm text-subtle">
        Modul în construcție. Vizualizările apar la pasul următor.
      </p>
    </div>
  );
}
