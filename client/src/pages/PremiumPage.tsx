import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { usePremium } from '@/hooks/use-premium'

const GITHUB = 'https://github.com/veereshshaiva'

const LINKS = [
  { title: 'Website', text: 'What the platform does and how to set it up.', href: '/site/index.html', action: 'Open website' },
  { title: 'GitHub', text: 'veereshshaiva', href: GITHUB, action: 'Open profile' },
]

export default function AboutPage() {
  const queryClient = useQueryClient()
  const { data } = usePremium()
  const sync = useMutation({
    mutationFn: () => apiFetch('/api/premium/sync', { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries(),
  })

  return (
    <div>
      <PageHeader title="ShaivaLLMPlatforms" description="One key for many AI models. Free and open source." />
      <div className="space-y-4">
        {LINKS.map((l) => (
          <div key={l.title} className="rounded-3xl border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{l.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{l.text}</p>
            </div>
            <a href={l.href} target="_blank" rel="noopener noreferrer">
              <Button size="sm">{l.action}<ExternalLink /></Button>
            </a>
          </div>
        ))}
        <div className="rounded-3xl border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Model list</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Version {data?.catalog.appliedVersion ?? 'bundled'}, from the free monthly feed of freellmapi.co.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => sync.mutate()} disabled={sync.isPending}>
            <RefreshCw className={sync.isPending ? 'animate-spin' : ''} />Check for updates
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Based on FreeLLMAPI by Tashfeen Ahmed, used under the MIT License.
        </p>
      </div>
    </div>
  )
}
