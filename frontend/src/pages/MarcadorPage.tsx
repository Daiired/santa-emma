import { Card } from "../components/ui/Tarjeta";

type PlaceholderPageProps = {
  title: string;
  description: string;
};

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>

      <Card>
        <div className="empty-state">
          Esta pantalla queda preparada para la siguiente fase de desarrollo.
        </div>
      </Card>
    </div>
  );
}
