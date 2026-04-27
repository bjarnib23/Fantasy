interface Props {
  fdr: number
  color: string
  label?: string
}

export default function FdrBadge({ fdr, color, label }: Props) {
  return (
    <span
      className="inline-flex items-center justify-center w-8 h-8 rounded text-white text-xs font-bold"
      style={{ backgroundColor: color }}
      title={`FDR: ${fdr}`}
    >
      {label ?? fdr}
    </span>
  )
}
