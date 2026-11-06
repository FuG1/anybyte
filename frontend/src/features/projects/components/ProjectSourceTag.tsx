export function ProjectSourceTag({ source }: { source: string }) {
  switch (source) {
    case "zip":
      return <span className="tag">ZIP-архив</span>;
    case "github":
      return <span className="tag">GitHub-репозиторий</span>;
    case "demo":
      return <span className="tag demo-tag">Демопроект</span>;
    default:
      return null;
  }
}
