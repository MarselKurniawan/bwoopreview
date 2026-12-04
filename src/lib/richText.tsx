import { ReactNode } from "react";

/** Inline formatting: **bold**, __underline__, *italic* */
export const renderInline = (text: string): ReactNode[] => {
  const nodes: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-extrabold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("__")) {
      nodes.push(
        <span key={key++} className="underline underline-offset-2">
          {token.slice(2, -2)}
        </span>
      );
    } else {
      nodes.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
};

type Block =
  | { type: "ol"; items: string[] }
  | { type: "ul"; items: string[] }
  | { type: "p"; text: string };

/** Parses lines into paragraphs, numbered lists (1. ) and bullet lists (- / • ) */
export const renderRichText = (raw: string): ReactNode => {
  const lines = raw.split("\n");
  const blocks: Block[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const ol = trimmed.match(/^\d+[.)]\s+(.*)$/);
    const ul = trimmed.match(/^[-*•]\s+(.*)$/);
    const prev = blocks[blocks.length - 1];

    if (ol) {
      if (prev && prev.type === "ol") prev.items.push(ol[1]);
      else blocks.push({ type: "ol", items: [ol[1]] });
    } else if (ul) {
      if (prev && prev.type === "ul") prev.items.push(ul[1]);
      else blocks.push({ type: "ul", items: [ul[1]] });
    } else {
      blocks.push({ type: "p", text: trimmed });
    }
  }

  return (
    <div className="space-y-1.5">
      {blocks.map((block, i) => {
        if (block.type === "ol") {
          return (
            <ol key={i} className="list-decimal pl-4 space-y-1">
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={i} className="list-disc pl-4 space-y-1">
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (!block.text) return <div key={i} className="h-1.5" />;
        return <p key={i}>{renderInline(block.text)}</p>;
      })}
    </div>
  );
};
