import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// react-markdown 默认不渲染原始 HTML，urlTransform 会拦截 javascript: 等危险链接。
export function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children: text, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {text}
            </a>
          ),
          table: ({ children: rows }) => (
            <div className="markdown-table">
              <table>{rows}</table>
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}