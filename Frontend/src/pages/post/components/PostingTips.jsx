import { Link } from 'react-router-dom'
import { Lightbulb, ShieldCheck, Sparkles } from 'lucide-react'

const TIPS = [
  { icon: Sparkles, text: 'Add clear, well-lit photos from multiple angles.' },
  { icon: ShieldCheck, text: 'Write an honest description to build buyer trust.' },
  { icon: Sparkles, text: 'Set a fair price by checking similar ads nearby.' },
]

function PostingTips() {
  return (
    <aside className="h-fit space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
        <Lightbulb size={18} className="text-olx-accent" />
        Need help getting started?
      </h3>
      <ul className="space-y-3 text-sm">
        {TIPS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-2 text-gray-600">
            <Icon size={15} className="mt-0.5 shrink-0 text-olx" />
            {text}
          </li>
        ))}
      </ul>
      <Link to="/blog" className="block text-sm font-semibold text-blue-600 hover:underline">
        Read more posting tips
      </Link>
    </aside>
  )
}

export default PostingTips
