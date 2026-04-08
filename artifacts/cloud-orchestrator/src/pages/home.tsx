import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRunOrchestration, useGetOrchestrationHistory, getGetOrchestrationHistoryQueryKey, useHealthCheck } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Server, Activity, ArrowRight, Play, CheckCircle2, XCircle, RefreshCw, Clock } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";

const schema = z.object({
  taskName: z.string().min(1, "Task name is required"),
});

export default function Home() {
  const queryClient = useQueryClient();
  const { data: history, isLoading: historyLoading } = useGetOrchestrationHistory();
  const { data: health } = useHealthCheck();
  const runOrchestration = useRunOrchestration();
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const [currentLogs, setCurrentLogs] = useState<any[]>([]);
  const [currentVerdict, setCurrentVerdict] = useState<any | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      taskName: "",
    },
  });

  const onSubmit = (values: z.infer<typeof schema>) => {
    setCurrentLogs([]);
    setCurrentVerdict(null);
    runOrchestration.mutate(
      { data: { taskName: values.taskName } },
      {
        onSuccess: (result) => {
          setCurrentVerdict(result);
          setCurrentLogs(result.logs || []);
          queryClient.invalidateQueries({ queryKey: getGetOrchestrationHistoryQueryKey() });
          form.reset();
        },
      }
    );
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [currentLogs, currentVerdict]);

  const getCloudColor = (cloud: string | null | undefined) => {
    if (!cloud) return "bg-gray-800 text-gray-300 border-gray-700";
    const lower = cloud.toLowerCase();
    if (lower.includes("aws")) return "bg-orange-500/10 text-orange-500 border-orange-500/20";
    if (lower.includes("azure")) return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    if (lower.includes("gcp")) return "bg-green-500/10 text-green-400 border-green-500/20";
    return "bg-gray-800 text-gray-300 border-gray-700";
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case "info": return "text-gray-400";
      case "success": return "text-emerald-400";
      case "error": return "text-red-400";
      case "warn": return "text-yellow-400";
      default: return "text-gray-400";
    }
  };

  return (
    <div className="min-h-screen w-full bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <Server className="w-8 h-8 text-primary" />
              Cross-Cloud Orchestrator
            </h1>
            <p className="text-muted-foreground mt-1 font-mono text-sm">mission control for serverless failover</p>
          </div>
          <div className="flex items-center gap-3 bg-secondary/50 px-4 py-2 rounded-md border border-border">
            <Activity className="w-4 h-4 text-primary" />
            <span className="text-sm font-mono text-foreground">API Status:</span>
            <Badge variant="outline" className={health ? "bg-primary/10 text-primary border-primary/20" : "bg-destructive/10 text-destructive border-destructive/20"}>
              {health ? "ONLINE" : "OFFLINE"}
            </Badge>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1 bg-card/50 border-border shadow-md">
            <CardHeader>
              <CardTitle className="text-lg font-mono flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                Dispatch Task
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="taskName"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input 
                            placeholder="e.g. process_video_batch_748" 
                            className="font-mono bg-background border-input focus-visible:ring-primary" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage className="text-destructive" />
                      </FormItem>
                    )}
                  />
                  <Button 
                    type="submit" 
                    disabled={runOrchestration.isPending}
                    className="w-full font-mono font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
                  >
                    {runOrchestration.isPending ? (
                      <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Orchestrating...</>
                    ) : (
                      <><Play className="w-4 h-4 mr-2" /> Run Workflow</>
                    )}
                  </Button>
                </form>
              </Form>

              <div className="mt-8 space-y-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Execution Pipeline</h3>
                <div className="flex items-center gap-2 opacity-50">
                  <Badge variant="outline" className="bg-orange-500/10 text-orange-500 border-orange-500/20 font-mono">AWS</Badge>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 font-mono">AZURE</Badge>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                  <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20 font-mono">GCP</Badge>
                </div>
                <p className="text-xs text-muted-foreground font-mono">Tasks failover sequentially if upstream providers timeout or return 500s.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 bg-[#0a0a0a] border-border shadow-xl overflow-hidden flex flex-col">
            <CardHeader className="bg-[#111] border-b border-border py-3 px-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                </div>
                <span className="ml-2 font-mono text-xs text-muted-foreground">terminal // stdout</span>
              </div>
              {runOrchestration.isPending && (
                <div className="flex items-center gap-2 text-primary font-mono text-xs animate-pulse">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  RUNNING
                </div>
              )}
            </CardHeader>
            <CardContent className="p-0 flex-grow relative min-h-[350px]">
              <ScrollArea className="h-[350px] w-full" ref={scrollRef}>
                <div className="p-4 font-mono text-sm space-y-1.5">
                  {currentLogs.length === 0 && !runOrchestration.isPending && !currentVerdict && (
                    <div className="text-muted-foreground opacity-50 select-none">
                      $ waiting for task dispatch...
                    </div>
                  )}
                  
                  {currentLogs.map((log, i) => (
                    <div key={i} className="flex items-start gap-3 hover:bg-white/5 p-1 rounded transition-colors group">
                      <span className="text-muted-foreground/40 shrink-0 text-xs mt-0.5">
                        {format(new Date(log.timestamp), 'HH:mm:ss.SSS')}
                      </span>
                      <div className="shrink-0 w-24">
                        {log.cloud ? (
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-4 rounded-sm ${getCloudColor(log.cloud)}`}>
                            {log.cloud.toUpperCase()}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 rounded-sm bg-gray-800 text-gray-400 border-gray-700">
                            SYSTEM
                          </Badge>
                        )}
                      </div>
                      <span className={`break-words ${getLevelColor(log.level)}`}>
                        {log.message}
                      </span>
                    </div>
                  ))}
                  
                  {currentVerdict && (
                    <div className={`mt-4 p-3 rounded border border-dashed ${currentVerdict.success ? 'bg-primary/5 border-primary/30' : 'bg-destructive/5 border-destructive/30'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        {currentVerdict.success ? <CheckCircle2 className="w-5 h-5 text-primary" /> : <XCircle className="w-5 h-5 text-destructive" />}
                        <span className={`font-bold ${currentVerdict.success ? 'text-primary' : 'text-destructive'}`}>
                          {currentVerdict.success ? 'TASK COMPLETED SUCCESSFULLY' : 'TASK FAILED ACROSS ALL CLOUDS'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs text-muted-foreground">
                        <div>
                          <span className="block opacity-50">COMPLETED BY</span>
                          <span className="text-foreground font-bold">{currentVerdict.completedBy || 'NONE'}</span>
                        </div>
                        <div>
                          <span className="block opacity-50">ATTEMPTS</span>
                          <span className="text-foreground">{currentVerdict.totalAttempts}</span>
                        </div>
                        <div>
                          <span className="block opacity-50">DURATION</span>
                          <span className="text-foreground">{currentVerdict.durationMs}ms</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card/30 border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-mono flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              Orchestration History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="flex justify-center p-8">
                <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader className="bg-secondary/50">
                    <TableRow className="hover:bg-transparent border-border">
                      <TableHead className="font-mono text-xs">TASK</TableHead>
                      <TableHead className="font-mono text-xs">STATUS</TableHead>
                      <TableHead className="font-mono text-xs">PROVIDER</TableHead>
                      <TableHead className="font-mono text-xs text-right">ATTEMPTS</TableHead>
                      <TableHead className="font-mono text-xs text-right">DURATION</TableHead>
                      <TableHead className="font-mono text-xs text-right">TIMESTAMP</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground font-mono text-sm">
                          No orchestration history found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      history?.map((record) => (
                        <TableRow key={record.id} className="border-border hover:bg-white/5">
                          <TableCell className="font-mono text-sm text-foreground">{record.taskName}</TableCell>
                          <TableCell>
                            {record.success ? (
                              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 rounded-sm px-1.5 py-0 h-5 font-mono text-[10px]">SUCCESS</Badge>
                            ) : (
                              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 rounded-sm px-1.5 py-0 h-5 font-mono text-[10px]">FAILED</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {record.completedBy ? (
                              <Badge variant="outline" className={`rounded-sm px-1.5 py-0 h-5 font-mono text-[10px] ${getCloudColor(record.completedBy)}`}>
                                {record.completedBy.toUpperCase()}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground/50 text-xs font-mono">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm text-muted-foreground">{record.totalAttempts}</TableCell>
                          <TableCell className="text-right font-mono text-sm text-muted-foreground">{record.durationMs}ms</TableCell>
                          <TableCell className="text-right font-mono text-xs text-muted-foreground/70">
                            {format(new Date(record.createdAt), 'MMM d, HH:mm:ss')}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}