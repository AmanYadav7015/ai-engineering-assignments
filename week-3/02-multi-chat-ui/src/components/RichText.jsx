import React from "react";

// Tiny, safe formatter for model replies: ``` fenced code, `inline code`, **bold**.
// Builds React elements (no innerHTML), so model text can never inject HTML.
function inline(text, keyBase) {
  const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 2) return <code key={`${keyBase}-${i}`}>{p.slice(1, -1)}</code>;
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={`${keyBase}-${i}`}>{p.slice(2, -2)}</strong>;
    return <React.Fragment key={`${keyBase}-${i}`}>{p}</React.Fragment>;
  });
}

export default function RichText({ text }) {
  const blocks = text.split(/```/);
  return (
    <div className="rich">
      {blocks.map((block, i) => {
        if (i % 2 === 1) {
          const nl = block.indexOf("\n");
          const lang = nl > -1 ? block.slice(0, nl).trim() : "";
          const code = (nl > -1 ? block.slice(nl + 1) : block).replace(/\n$/, "");
          return (
            <pre key={i} className="codeblock">
              {lang && <span className="lang">{lang}</span>}
              <code>{code}</code>
            </pre>
          );
        }
        const prose = block.replace(/^\n+|\n+$/g, "").replace(/^(\s*)[*-] /gm, "$1• ");
        return prose.trim() ? <p key={i}>{inline(prose, i)}</p> : null;
      })}
    </div>
  );
}
