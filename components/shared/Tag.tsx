export function Tag({children,tone='default'}:{children:React.ReactNode;tone?:'default'|'lime'|'warm'}){return <span className={`tag tag--${tone}`}>{children}</span>}
