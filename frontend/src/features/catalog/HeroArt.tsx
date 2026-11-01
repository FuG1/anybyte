import { ArrowUpRight, ShieldCheck, Terminal } from "lucide-react";
import { Brand } from "../../shared/ui/Brand";

export function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-grid" />
      <div className="hero-orbit orbit-one" />
      <div className="hero-orbit orbit-two" />
      <div className="hero-glyph">
        <Brand symbolOnly />
      </div>
      <div className="hero-terminal">
        <div className="terminal-header">
          <span>
            <i />
            <i />
            <i />
          </span>
          <span>next-chapter.ts</span>
          <Terminal size={13} />
        </div>
        <code>
          <span className="code-purple">const</span> project = {"{"}
          <br />
          　idea: <span className="code-lime">'something great'</span>,<br />
          　status: <span className="code-lime">'ready for you'</span>,<br />
          　nextChapter: <span className="code-purple">true</span>
          <br />
          {"}"};<br />
          <br />
          <span className="code-comment">// Всё только начинается.</span>
        </code>
      </div>
      <div className="floating-audit">
        <span className="floating-audit-icon">
          <ShieldCheck size={20} />
        </span>
        <div>
          <small>Хорошим идеям нужен следующий шаг.</small>
          <strong>
            Новая глава — за вами <ArrowUpRight size={15} />
          </strong>
        </div>
      </div>
      <span className="hero-spark">✳</span>
      <span className="hero-coordinates">55.7558° N　37.6173° E</span>
    </div>
  );
}
