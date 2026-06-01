import { Card, CardContent } from "@/components/ui/card";
import { EngineeringNote, FormulaBlock, RoboticsTip } from "@/components/lesson-aids";

export function LessonContent({ content }: { content: string }) {
  const blocks = parseMarkdown(content);
  return (
    <div className="space-y-5">
      <EngineeringNote>
        Before changing code, connect the command to the physical joint: axis, torque, power path, and the motion error you expect to measure.
      </EngineeringNote>
      {blocks.map((block, index) => {
        if (block.type === "h1") return <h1 key={index} className="font-display text-4xl font-semibold">{block.text}</h1>;
        if (block.type === "h2") return <h2 key={index} className="pt-4 font-display text-2xl font-semibold">{block.text}</h2>;
        if (block.type === "code") {
          return (
            <pre key={index} className="overflow-x-auto rounded-lg border bg-black/60 p-4 text-sm text-sky-100">
              <code>{block.text}</code>
            </pre>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={index} className="grid gap-2 pl-5 text-muted-foreground">
              {block.items.map((item) => (
                <li key={item} className="list-disc leading-7">{item}</li>
              ))}
            </ul>
          );
        }
        return <p key={index} className="leading-8 text-muted-foreground">{block.text}</p>;
      })}
      <FormulaBlock
        formula={"theta_target -> servo command -> measured joint angle -> correction"}
        caption="Use this loop while testing. Command small, observe the real arm, then adjust the model or hardware."
      />
      <RoboticsTip>
        If motion looks wrong, debug in this order: mechanical binding, power supply, signal wiring, servo limits, then software.
      </RoboticsTip>
      <Card className="border-sky-400/20 bg-sky-400/10">
        <CardContent className="p-5">
          <p className="font-semibold text-sky-100">Ask RoboForge AI Tutor</p>
          <p className="mt-2 text-sm text-sky-100/70">Coming soon: AI-powered robotics doubt solver.</p>
        </CardContent>
      </Card>
    </div>
  );
}

type Block =
  | { type: "h1" | "h2" | "p" | "code"; text: string }
  | { type: "list"; items: string[] };

function parseMarkdown(markdown: string): Block[] {
  const lines = markdown.split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let code: string[] = [];
  let inCode = false;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "p", text: paragraph.join(" ") });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push({ type: "list", items: list });
      list = [];
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (inCode) {
        blocks.push({ type: "code", text: code.join("\n") });
        code = [];
        inCode = false;
      } else {
        flushParagraph();
        flushList();
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      code.push(line);
      continue;
    }
    if (line.startsWith("# ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h1", text: line.replace("# ", "") });
      continue;
    }
    if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h2", text: line.replace("## ", "") });
      continue;
    }
    if (line.startsWith("- ")) {
      flushParagraph();
      list.push(line.replace("- ", ""));
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushList();
  return blocks;
}
