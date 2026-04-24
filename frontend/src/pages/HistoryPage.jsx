import { useEffect, useState } from 'react'
import { historyAPI } from '../services/api'
import { useToast } from '../context/ToastContext'
import { Clock, Trash2, Database, Upload, Camera, ArrowLeft, ArrowRight, Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Progress } from '@/components/ui/progress'

export default function HistoryPage() {
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  const loadHistory = async (p = 1) => {
    setLoading(true)
    try {
      const data = await historyAPI.getHistory(p)
      setPredictions(data.predictions)
      setTotalPages(data.pages)
      setPage(data.page)
    } catch (err) {
      toast.error('Failed to load history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadHistory(1) }, [])

  const handleDelete = async (id) => {
    try {
      await historyAPI.delete(id)
      toast.success('Deleted successfully.')
      loadHistory(page)
    } catch {
      toast.error('Delete failed.')
    }
  }

  return (
    <main className="min-h-screen py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold flex items-center gap-2 tracking-tight">
            <Clock className="w-8 h-8 text-primary" /> Detection History
          </h1>
          <p className="text-muted-foreground text-lg">All your past sign detections stored securely in the cloud.</p>
        </div>
        {!loading && predictions.length > 0 && (
          <Badge variant="outline" className="px-3 py-1.5 text-sm w-fit bg-background">
            <Database className="w-4 h-4 mr-2" />
            {predictions.length} records on this page
          </Badge>
        )}
      </div>

      {loading ? (
        <Card className="min-h-[400px] flex items-center justify-center border-dashed bg-muted/10">
          <CardContent className="flex flex-col items-center p-6 space-y-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-muted-foreground font-medium">Loading history...</p>
          </CardContent>
        </Card>
      ) : predictions.length === 0 ? (
        <Card className="min-h-[400px] flex items-center justify-center border-dashed bg-muted/10">
          <CardContent className="flex flex-col items-center text-center p-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Activity className="w-8 h-8 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-semibold tracking-tight">No detections yet</h3>
              <p className="text-muted-foreground">Run your first sign detection to see results here.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="overflow-hidden border-muted shadow-sm">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[60px] text-center">#</TableHead>
                    <TableHead className="font-semibold">Detected Sign</TableHead>
                    <TableHead className="w-[200px] font-semibold">Confidence</TableHead>
                    <TableHead className="font-semibold">Source</TableHead>
                    <TableHead className="font-semibold">Date</TableHead>
                    <TableHead className="w-[80px] text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {predictions.map((p, i) => {
                    const conf = Math.round(p.confidence * 100)
                    let confColorClass = "text-red-500"
                    if (conf >= 80) confColorClass = "text-green-500"
                    else if (conf >= 50) confColorClass = "text-amber-500"

                    return (
                      <TableRow key={p._id} className="group hover:bg-muted/30 transition-colors">
                        <TableCell className="text-center font-medium text-muted-foreground">
                          {(page - 1) * 10 + i + 1}
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold text-lg tracking-tight">{p.detectedLabel}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Progress value={conf} className="h-2 w-24 bg-muted/50" />
                            <span className={`text-sm font-bold w-10 ${confColorClass}`}>{conf}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={p.source === 'live' ? 'outline' : 'secondary'} className="flex w-fit items-center gap-1.5 capitalize">
                            {p.source === 'live' ? <Camera className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
                            {p.source || 'Upload'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                            onClick={() => handleDelete(p._id)}
                            title={`Delete prediction ${p.detectedLabel}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 py-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadHistory(page - 1)}
                disabled={page <= 1}
                className="w-24"
              >
                <ArrowLeft className="w-4 h-4 mr-2" /> Prev
              </Button>
              <div className="text-sm font-medium text-muted-foreground flex items-center justify-center w-32 border rounded-md h-9 bg-muted/20">
                Page {page} of {totalPages}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadHistory(page + 1)}
                disabled={page >= totalPages}
                className="w-24"
              >
                Next <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}
        </div>
      )}
    </main>
  )
}
