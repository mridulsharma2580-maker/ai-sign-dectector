import { Link } from 'react-router-dom'
import { Globe, Code2, Server, Database, BrainCircuit, Activity, Upload, Camera, HelpCircle, Blocks } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const stack = [
  { icon: Code2, label: 'React + Vite', desc: 'Fast, modern frontend framework' },
  { icon: Server, label: 'Node.js + Express', desc: 'Robust REST API & websocket server' },
  { icon: Activity, label: 'Python + Flask', desc: 'AI inference microservice' },
  { icon: BrainCircuit, label: 'YOLOv5', desc: 'Real-time object detection model' },
  { icon: Database, label: 'MongoDB', desc: 'Flexible NoSQL database' },
  { icon: Blocks, label: 'Socket.io', desc: 'Live webcam streaming' },
]

const faqs = [
  {
    q: 'What signs can it detect?',
    a: 'The system supports all 26 ASL alphabet letters (A–Z) plus common words like Hello, Thank You, I Love You, Yes, No, Help, and more.',
  },
  {
    q: 'Does it work without an account?',
    a: 'Yes! You can use image upload and live detection without registering. An account is only required to save and view your detection history.',
  },
  {
    q: 'How accurate is the detection?',
    a: 'The YOLOv5 model achieves high accuracy on standard ASL datasets. Accuracy depends on lighting, background, and hand positioning.',
  },
  {
    q: 'Is the webcam data stored?',
    a: 'No raw video is stored. Only the prediction result (label + confidence) is saved to the database when you are logged in.',
  },
]

export default function AboutPage() {
  return (
    <main className="min-h-screen py-12 px-4 md:px-6">
      <div className="container mx-auto max-w-4xl space-y-16">
        
        {/* Hero */}
        <section className="text-center space-y-4">
          <Badge variant="secondary" className="mb-4">Our Mission</Badge>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            About <span className="text-primary">SignSense AI</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            SignSense AI bridges the communication gap for the deaf and hard-of-hearing community
            by using cutting-edge computer vision to make sign language accessible to everyone.
          </p>
        </section>

        {/* Mission */}
        <section>
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="flex flex-col items-center text-center p-8 space-y-4">
              <div className="p-3 bg-background rounded-full shadow-sm mb-2">
                <Globe className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Our Mission</h2>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
                Over 70 million deaf people worldwide use sign language as their primary means of
                communication. SignSense AI aims to make sign language detection fast, free, and
                accurate — helping break barriers between the deaf community and the hearing world.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Tech Stack */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 border-b pb-4">
            <Blocks className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">Technology Stack</h2>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {stack.map(({ icon: Icon, label, desc }) => (
              <Card key={label} className="bg-card/50">
                <CardHeader className="p-4 flex flex-row items-center gap-4 space-y-0">
                  <div className="p-2 bg-muted rounded-md">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{label}</CardTitle>
                    <CardDescription className="text-xs mt-1">{desc}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 border-b pb-4">
            <HelpCircle className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">FAQ</h2>
          </div>
          <div className="space-y-4">
            {faqs.map(({ q, a }) => (
              <Card key={q}>
                <CardHeader className="py-4">
                  <CardTitle className="text-lg font-semibold">{q}</CardTitle>
                </CardHeader>
                <CardContent className="pb-4 pt-0 text-muted-foreground">
                  {a}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section>
          <Card className="text-center py-10 px-6 border-dashed bg-muted/10">
            <CardHeader>
              <CardTitle className="text-3xl font-bold tracking-tight mb-2">Ready to Try It?</CardTitle>
              <CardDescription className="text-lg">Upload a photo or open your camera to see SignSense AI in action.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row justify-center gap-4 pt-6">
              <Button asChild size="lg">
                <Link to="/upload">
                  <Upload className="w-5 h-5 mr-2" /> Upload Image
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link to="/live">
                  <Camera className="w-5 h-5 mr-2" /> Live Camera
                </Link>
              </Button>
            </CardContent>
          </Card>
        </section>

      </div>
    </main>
  )
}
