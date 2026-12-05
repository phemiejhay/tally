export function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <div className="card empty-state">
      <h2>{title}</h2>
      <p className="muted">{text}</p>
    </div>
  );
}
