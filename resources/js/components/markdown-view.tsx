import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from '@/components/code-block';
import { cn } from '@/lib/utils';

/**
 * Prose styling is written out rather than pulled from a typography plugin so
 * the rendered Markdown sits on the same scale as the rest of the app. Headings
 * move down one level, because the page around the text already has its h1.
 */
export function MarkdownView({
    body,
    className,
}: {
    body: string;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'max-w-[70ch] text-[15px] leading-[1.7] text-foreground',
                '[&>*+*]:mt-4',
                '[&_h2]:mt-8 [&_h2]:text-[24px] [&_h2]:leading-tight [&_h2]:font-bold [&>:first-child]:mt-0',
                '[&_h3]:mt-8 [&_h3]:text-[18px] [&_h3]:font-bold',
                '[&_h4]:mt-6 [&_h4]:text-[15px] [&_h4]:font-bold',
                '[&_p]:text-foreground/90',
                '[&_a]:underline [&_a]:decoration-border-strong [&_a]:underline-offset-4 hover:[&_a]:decoration-foreground',
                '[&_li]:mt-1.5 [&_li]:text-foreground/90 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5',
                '[&_blockquote]:border-l-2 [&_blockquote]:border-border-strong [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground',
                '[&_hr]:border-border',
                '[&_table]:w-full [&_table]:border-collapse [&_table]:text-[14px]',
                '[&_th]:border-b [&_th]:border-border-strong [&_th]:pr-4 [&_th]:pb-2 [&_th]:text-left [&_th]:font-bold',
                '[&_td]:border-b [&_td]:border-border [&_td]:py-2 [&_td]:pr-4 [&_td]:align-top',
                '[&_:not(pre)>code]:rounded-sm [&_:not(pre)>code]:bg-sunken [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.85em]',
                className,
            )}
        >
            <Markdown
                remarkPlugins={[remarkGfm]}
                components={{
                    h1: ({ children }) => <h2>{children}</h2>,
                    h2: ({ children }) => <h3>{children}</h3>,
                    h3: ({ children }) => <h4>{children}</h4>,
                    h4: ({ children }) => <h5>{children}</h5>,
                    h5: ({ children }) => <h6>{children}</h6>,
                    code({ className: codeClass, children, ...props }) {
                        const match = /language-(\w+)/.exec(codeClass ?? '');
                        const text = String(children).replace(/\n$/, '');

                        // A block always ends in a line break, inline code never
                        // holds one. A block without a language stays a block.
                        if (!match && !String(children).includes('\n')) {
                            return (
                                <code className={codeClass} {...props}>
                                    {children}
                                </code>
                            );
                        }

                        return (
                            <div className="overflow-hidden rounded-lg bg-sunken">
                                <CodeBlock
                                    code={text}
                                    language={match?.[1] ?? 'text'}
                                    lineNumbers={false}
                                />
                            </div>
                        );
                    },
                    // A wide table scrolls by itself, not the whole page.
                    table({ children }) {
                        return (
                            <div className="scrollbar-slim overflow-x-auto">
                                <table>{children}</table>
                            </div>
                        );
                    },
                    pre({ children }) {
                        return <>{children}</>;
                    },
                }}
            >
                {body}
            </Markdown>
        </div>
    );
}
