interface Props {
  label: string
  value: number
  color?: string
}

export default function RatingBar({ label, value, color = 'bg-[#37003c]' }: Props) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-20 text-gray-500 capitalize">{label}</span>
      <div className="flex-1 bg-gray-200 rounded-full h-2">
        <div
          className={`${color} h-2 rounded-full transition-all`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-8 text-right text-gray-700 font-medium">{value}</span>
    </div>
  )
}
