import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  FileText,
  Upload,
  Trash2,
  Send,
  Loader2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Clock,
  FileCheck,
  Download,
  X
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

// Agent Configuration
const AGENT_ID = "695f9765566bcffb7aeba1de"
const RAG_ID = "695f974f06f3c179e67564a5"

// TypeScript interfaces based on response schema
interface Finding {
  title: string
  description: string
  severity: 'low' | 'medium' | 'high'
}

interface TestResult {
  analysis: string
  findings: Finding[]
  score?: number
  recommendations: string[]
}

interface PolicyTestResponse {
  status: 'success' | 'error'
  result: TestResult
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface TestHistory {
  id: string
  scenario: string
  timestamp: string
  status: 'success' | 'error'
  score?: number
  response: PolicyTestResponse
}

interface PolicyDocument {
  id: string
  name: string
  uploadDate: string
  size: string
}

// Sample test scenarios
const sampleScenarios = [
  "Employee wants to work remotely from another country for 3 months",
  "Manager approving overtime without written request",
  "Sharing customer data with third-party vendor",
  "Using personal device to access company confidential files",
  "Employee requesting 30 days of unpaid leave"
]

// Sample policy documents
const initialPolicies: PolicyDocument[] = [
  { id: '1', name: 'Remote Work Policy.pdf', uploadDate: '2024-12-15', size: '2.4 MB' },
  { id: '2', name: 'Data Privacy Policy.pdf', uploadDate: '2024-12-10', size: '1.8 MB' },
  { id: '3', name: 'Time and Attendance Policy.pdf', uploadDate: '2024-12-05', size: '1.2 MB' }
]

export default function Home() {
  // State management
  const [scenario, setScenario] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentResponse, setCurrentResponse] = useState<PolicyTestResponse | null>(null)
  const [testHistory, setTestHistory] = useState<TestHistory[]>([])
  const [policies, setPolicies] = useState<PolicyDocument[]>(initialPolicies)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null)

  const charLimit = 500
  const charCount = scenario.length

  // Handle scenario testing
  const handleTestScenario = async () => {
    if (!scenario.trim()) {
      setError('Please enter a scenario to test')
      return
    }

    setLoading(true)
    setError(null)
    setCurrentResponse(null)

    try {
      const result = await callAIAgent(scenario, AGENT_ID)

      if (result.success) {
        const response = result.response as PolicyTestResponse
        setCurrentResponse(response)

        // Add to history
        const historyItem: TestHistory = {
          id: `test-${Date.now()}`,
          scenario: scenario,
          timestamp: new Date().toISOString(),
          status: response.status,
          score: response.result.score,
          response: response
        }
        setTestHistory(prev => [historyItem, ...prev])
        setSelectedHistoryId(null)
      } else {
        setError(result.error || 'Failed to test scenario')
      }
    } catch (err) {
      setError('Network error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    const file = files[0]

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB')
      return
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|docx|txt)$/i)) {
      setError('Only PDF, DOCX, and TXT files are allowed')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 200)

    try {
      // In a real implementation, upload to the knowledge base using the RAG_ID
      // For now, simulate the upload
      await new Promise(resolve => setTimeout(resolve, 2000))

      const newPolicy: PolicyDocument = {
        id: `policy-${Date.now()}`,
        name: file.name,
        uploadDate: new Date().toISOString().split('T')[0],
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`
      }

      setPolicies(prev => [newPolicy, ...prev])
      setUploadProgress(100)

      setTimeout(() => {
        setIsUploading(false)
        setUploadProgress(0)
      }, 500)
    } catch (err) {
      setError('Failed to upload file')
      setIsUploading(false)
      setUploadProgress(0)
    } finally {
      clearInterval(progressInterval)
    }
  }

  // Handle policy deletion
  const handleDeletePolicy = (id: string) => {
    setPolicies(prev => prev.filter(p => p.id !== id))
  }

  // Handle history item click
  const handleHistoryClick = (item: TestHistory) => {
    setSelectedHistoryId(item.id)
    setCurrentResponse(item.response)
    setScenario(item.scenario)
  }

  // Clear scenario
  const handleClear = () => {
    setScenario('')
    setError(null)
    setCurrentResponse(null)
    setSelectedHistoryId(null)
  }

  // Export results
  const handleExport = () => {
    if (!currentResponse) return

    const exportData = {
      scenario,
      timestamp: new Date().toISOString(),
      results: currentResponse
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `policy-test-${Date.now()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-500'
      case 'medium': return 'bg-amber-500'
      case 'low': return 'bg-green-500'
      default: return 'bg-gray-500'
    }
  }

  // Get status badge variant
  const getStatusBadge = (score?: number) => {
    if (!score && score !== 0) return { text: 'N/A', className: 'bg-gray-500' }
    if (score >= 80) return { text: 'Pass', className: 'bg-green-500' }
    if (score >= 50) return { text: 'Partial', className: 'bg-amber-500' }
    return { text: 'Fail', className: 'bg-red-500' }
  }

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Left Sidebar - History & Scenarios */}
      <div className="w-80 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200">
          <h1 className="text-xl font-bold text-slate-900">Policy Tester</h1>
          <p className="text-sm text-slate-600 mt-1">Test scenarios against policies</p>
        </div>

        <Tabs defaultValue="history" className="flex-1 flex flex-col">
          <TabsList className="w-full grid grid-cols-2 rounded-none border-b border-slate-200">
            <TabsTrigger value="history">Test History</TabsTrigger>
            <TabsTrigger value="scenarios">Sample Tests</TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="flex-1 m-0 p-0">
            <ScrollArea className="h-full">
              <div className="p-4 space-y-2">
                {testHistory.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <FileCheck className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm">No tests yet</p>
                    <p className="text-xs mt-1">Run a test to see results here</p>
                  </div>
                ) : (
                  testHistory.map(item => {
                    const statusBadge = getStatusBadge(item.score)
                    return (
                      <Card
                        key={item.id}
                        className={cn(
                          "cursor-pointer hover:bg-slate-50 transition-colors",
                          selectedHistoryId === item.id && "ring-2 ring-blue-500"
                        )}
                        onClick={() => handleHistoryClick(item)}
                      >
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">
                                {item.scenario.substring(0, 50)}...
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <Clock className="h-3 w-3 text-slate-400" />
                                <p className="text-xs text-slate-500">
                                  {new Date(item.timestamp).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <Badge className={cn("text-xs", statusBadge.className)}>
                              {statusBadge.text}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="scenarios" className="flex-1 m-0 p-0">
            <ScrollArea className="h-full">
              <div className="p-4 space-y-2">
                <p className="text-xs text-slate-600 mb-3">Click to use a sample scenario</p>
                {sampleScenarios.map((sample, idx) => (
                  <Card
                    key={idx}
                    className="cursor-pointer hover:bg-slate-50 transition-colors"
                    onClick={() => setScenario(sample)}
                  >
                    <CardContent className="p-3">
                      <p className="text-sm text-slate-700">{sample}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Scenario Testing</h2>
              <p className="text-sm text-slate-600">Enter a scenario to test against your policy documents</p>
            </div>
            <Button
              variant="outline"
              onClick={() => setRightPanelOpen(!rightPanelOpen)}
            >
              {rightPanelOpen ? 'Hide' : 'Show'} Documents
              <ChevronRight className={cn("h-4 w-4 ml-2 transition-transform", rightPanelOpen && "rotate-180")} />
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <ScrollArea className="flex-1">
          <div className="p-6 max-w-4xl mx-auto w-full">
            {/* Scenario Input */}
            <Card>
              <CardHeader>
                <CardTitle>Test Scenario</CardTitle>
                <CardDescription>Describe the scenario you want to test against your policies</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Textarea
                    placeholder="Describe the scenario you want to test..."
                    value={scenario}
                    onChange={(e) => setScenario(e.target.value.substring(0, charLimit))}
                    className="min-h-[120px] resize-none"
                    disabled={loading}
                  />
                  <div className="flex items-center justify-between mt-2">
                    <p className={cn(
                      "text-sm",
                      charCount >= charLimit ? "text-red-600" : "text-slate-500"
                    )}>
                      {charCount} / {charLimit} characters
                    </p>
                  </div>
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-2">
                  <Button
                    onClick={handleTestScenario}
                    disabled={loading || !scenario.trim()}
                    className="flex-1"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Test Scenario
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleClear}
                    disabled={loading}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Results Display */}
            {currentResponse && (
              <div className="mt-6 space-y-4">
                {/* Status Overview */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Test Results</CardTitle>
                      <Button variant="outline" size="sm" onClick={handleExport}>
                        <Download className="h-4 w-4 mr-2" />
                        Export
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {currentResponse.result.score !== undefined && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-slate-700">Compliance Score</span>
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-slate-900">
                              {currentResponse.result.score}
                            </span>
                            <Badge className={getStatusBadge(currentResponse.result.score).className}>
                              {getStatusBadge(currentResponse.result.score).text}
                            </Badge>
                          </div>
                        </div>
                        <Progress value={currentResponse.result.score} className="h-2" />
                      </div>
                    )}

                    {currentResponse.result.analysis && (
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 mb-2">Analysis</h4>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {currentResponse.result.analysis}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Findings */}
                {currentResponse.result.findings && currentResponse.result.findings.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Findings</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Accordion type="single" collapsible className="w-full">
                        {currentResponse.result.findings.map((finding, idx) => (
                          <AccordionItem key={idx} value={`finding-${idx}`}>
                            <AccordionTrigger className="hover:no-underline">
                              <div className="flex items-center gap-3 text-left">
                                <div className={cn(
                                  "h-2 w-2 rounded-full flex-shrink-0",
                                  getSeverityColor(finding.severity)
                                )} />
                                <div className="flex-1">
                                  <p className="font-medium text-slate-900">{finding.title}</p>
                                  <p className="text-xs text-slate-500 capitalize">
                                    {finding.severity} severity
                                  </p>
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent>
                              <div className="pl-5 pt-2">
                                <p className="text-sm text-slate-700 leading-relaxed">
                                  {finding.description}
                                </p>
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  </Card>
                )}

                {/* Recommendations */}
                {currentResponse.result.recommendations && currentResponse.result.recommendations.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Recommendations</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {currentResponse.result.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-3">
                            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-slate-700 leading-relaxed">{rec}</p>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Right Sidebar - Policy Documents */}
      <Collapsible open={rightPanelOpen} onOpenChange={setRightPanelOpen}>
        <CollapsibleContent className="w-80 bg-white border-l border-slate-200 flex flex-col">
          <div className="p-4 border-b border-slate-200">
            <h3 className="font-semibold text-slate-900">Policy Documents</h3>
            <p className="text-xs text-slate-600 mt-1">Upload and manage your policies</p>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
              {/* Upload Area */}
              <Card className="border-dashed border-2 border-slate-300 bg-slate-50">
                <CardContent className="p-4">
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <div className="flex flex-col items-center text-center">
                      <Upload className="h-8 w-8 text-slate-400 mb-2" />
                      <p className="text-sm font-medium text-slate-700">
                        Upload Policy Document
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        PDF, DOCX, or TXT (max 10MB)
                      </p>
                    </div>
                    <input
                      id="file-upload"
                      type="file"
                      className="hidden"
                      accept=".pdf,.docx,.txt"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                    />
                  </label>

                  {isUploading && (
                    <div className="mt-3 space-y-2">
                      <Progress value={uploadProgress} className="h-2" />
                      <p className="text-xs text-slate-600 text-center">
                        Uploading... {uploadProgress}%
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Policy List */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                  Uploaded Policies ({policies.length})
                </h4>

                {policies.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <FileText className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm">No policies uploaded</p>
                  </div>
                ) : (
                  policies.map(policy => (
                    <Card key={policy.id} className="hover:bg-slate-50 transition-colors">
                      <CardContent className="p-3">
                        <div className="flex items-start gap-3">
                          <FileText className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {policy.name}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                              <span>{policy.uploadDate}</span>
                              <Separator orientation="vertical" className="h-3" />
                              <span>{policy.size}</span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeletePolicy(policy.id)}
                            className="h-8 w-8 p-0 flex-shrink-0"
                          >
                            <Trash2 className="h-4 w-4 text-slate-500 hover:text-red-600" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </ScrollArea>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}
