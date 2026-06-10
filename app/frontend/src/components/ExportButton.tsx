import { Download } from 'lucide-react'

interface ExportButtonProps {
  href: string
  label?: string
  className?: string
}

export default function ExportButton({ href, label = 'Export CSV', className }: ExportButtonProps) {
  return (
    <a
      href={href}
      download
      className={`inline-flex items-center gap-2 px-4 py-2 bg-reiq-navy text-white rounded-lg hover:bg-reiq-navy-light transition-colors text-sm font-medium ${className ?? ''}`}
    >
      <Download size={16} />
      {label}
    </a>
  )
}
