import { Link } from 'react-router-dom'
import { Upload, Camera, BrainCircuit, Activity, BarChart3, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import InteractiveHero from '../components/InteractiveHero'
import CursorParticles from '../components/CursorParticles'

const features = [
  {
    icon: Upload,
    title: 'Image Upload',
    desc: 'Upload any hand sign photo and get instant AI-powered detection results.',
  },
  {
    icon: Camera,
    title: 'Live Camera',
    desc: 'Stream live from your webcam for real-time sign language recognition.',
  },
  {
    icon: BrainCircuit,
    title: 'XGBoost ML',
    desc: 'Powered by state-of-the-art XGBoost trees mapped to MediaPipe spatial landmarks.',
  },
  {
    icon: BarChart3,
    title: 'History & Analytics',
    desc: 'Track every detection, review confidence scores, and analyze your records.',
  },
]

export default function HomePage() {
  return (
    <main className="min-h-screen py-6 px-4 md:px-6 overflow-hidden relative">
      {/* ── Background Physics Engine ───────────────────────────────────────── */}
      <CursorParticles />
      
      {/* ── Vercel-like Interactive Hero with Action Buttons ──────────────── */}
      <InteractiveHero>
        {/* ── Action Buttons ─────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row justify-center gap-4 relative z-20">
          <Button asChild size="lg" className="h-14 px-8 text-lg bg-white text-black hover:bg-zinc-200">
            <Link to="/upload">
              <Upload className="w-5 h-5 mr-2" />
              Try Image Upload
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-14 px-8 text-lg border-zinc-700 hover:bg-zinc-800">
            <Link to="/live">
              <Camera className="w-5 h-5 mr-2" />
              Open Live Camera
            </Link>
          </Button>
        </div>
      </InteractiveHero>

      {/* ── Features ───────────────────────────────────────────────────────── */}
      <section className="container mx-auto max-w-5xl py-16 space-y-8">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-bold tracking-tight">Everything You Need</h2>
          <p className="text-muted-foreground">From upload to real-time detection — all in one place.</p>
        </div>
        
        <div className="grid sm:grid-cols-2 gap-6 pt-8">
          {features.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="bg-card/50 backdrop-blur-sm border-muted">
              <CardHeader className="space-y-1">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <CardTitle className="text-xl">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">{desc}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────────────── */}
      <section className="container mx-auto max-w-5xl py-16">
        <Card className="bg-primary/5 border-primary/20 text-center py-12 px-6">
          <CardHeader>
            <CardTitle className="text-3xl font-bold tracking-tight mb-2">Ready to Detect?</CardTitle>
            <CardDescription className="text-lg">No setup required. Start detecting signs in seconds.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row justify-center gap-4 pt-6">
            <Button asChild size="lg">
              <Link to="/register">
                Get Started Free
                <ChevronRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/about">Learn More</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
