/**
 * ReportScheduler Component - Comprehensive scheduling wizard
 */

'use client';

import React, { useState } from 'react';
import { Calendar, Clock, Mail, FileText, Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import { useCreateSchedule } from '../../hooks/use-schedules';
import type { CreateScheduleRequest, ScheduleFrequency, DeliveryFormat, DayOfWeek } from '../../types';

interface ReportSchedulerProps {
  reportId: string;
  reportName: string;
  onClose?: () => void;
  onSuccess?: () => void;
}

export function ReportScheduler({ reportId, reportName, onClose, onSuccess }: ReportSchedulerProps) {
  const { toast } = useToast();
  const createSchedule = useCreateSchedule();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<CreateScheduleRequest>>({
    reportId,
    name: `${reportName} - Scheduled`,
    frequency: 'daily' as ScheduleFrequency,
    configuration: { time: '09:00', hour: 9, minute: 0 },
    delivery: {
      recipients: [],
      format: ['pdf' as DeliveryFormat],
      subject: `Scheduled Report: ${reportName}`,
      attachReports: true,
    },
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  const handleSubmit = async () => {
    try {
      await createSchedule.mutateAsync(formData as CreateScheduleRequest);
      toast({ title: 'Schedule created', description: 'Report schedule created successfully' });
      onSuccess?.();
      onClose?.();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create schedule',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
      <div className="fixed inset-y-0 right-0 w-[700px] bg-background shadow-lg border-l">
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-6 py-4 border-b">
            <h2 className="text-lg font-semibold">Schedule Report</h2>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <Tabs value={`step-${step}`} className="flex-1 overflow-hidden">
            <TabsList className="grid w-full grid-cols-4 px-6 pt-4">
              <TabsTrigger value="step-1" onClick={() => setStep(1)}>
                <Clock className="h-4 w-4 mr-2" />
                Frequency
              </TabsTrigger>
              <TabsTrigger value="step-2" onClick={() => setStep(2)}>
                <Mail className="h-4 w-4 mr-2" />
                Recipients
              </TabsTrigger>
              <TabsTrigger value="step-3" onClick={() => setStep(3)}>
                <FileText className="h-4 w-4 mr-2" />
                Format
              </TabsTrigger>
              <TabsTrigger value="step-4" onClick={() => setStep(4)}>
                <Settings className="h-4 w-4 mr-2" />
                Options
              </TabsTrigger>
            </TabsList>

            <div className="overflow-y-auto p-6 space-y-6">
              <TabsContent value="step-1" className="space-y-4">
                <div>
                  <Label>Schedule Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Frequency</Label>
                  <Select
                    value={formData.frequency}
                    onValueChange={(v) => setFormData({ ...formData, frequency: v as ScheduleFrequency })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="once">One Time</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="custom_cron">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={formData.configuration?.time}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        configuration: { ...formData.configuration, time: e.target.value },
                      })
                    }
                  />
                </div>
              </TabsContent>

              <TabsContent value="step-2" className="space-y-4">
                <div>
                  <Label>Email Recipients (comma-separated)</Label>
                  <Textarea
                    placeholder="email@example.com, another@example.com"
                    rows={4}
                    onChange={(e) => {
                      const emails = e.target.value
                        .split(',')
                        .map((email) => ({ email: email.trim() }));
                      setFormData({
                        ...formData,
                        delivery: { ...formData.delivery!, recipients: emails },
                      });
                    }}
                  />
                </div>
                <div>
                  <Label>Email Subject</Label>
                  <Input
                    value={formData.delivery?.subject}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        delivery: { ...formData.delivery!, subject: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Email Body</Label>
                  <Textarea
                    placeholder="Custom email message..."
                    rows={6}
                    value={formData.delivery?.emailBody || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        delivery: { ...formData.delivery!, emailBody: e.target.value },
                      })
                    }
                  />
                </div>
              </TabsContent>

              <TabsContent value="step-3" className="space-y-4">
                <div>
                  <Label>Report Format</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {(['pdf', 'csv', 'excel', 'json'] as DeliveryFormat[]).map((format) => (
                      <Card
                        key={format}
                        className="p-3 cursor-pointer hover:bg-accent"
                        onClick={() => {
                          const formats = formData.delivery?.format || [];
                          const newFormats = formats.includes(format)
                            ? formats.filter((f) => f !== format)
                            : [...formats, format];
                          setFormData({
                            ...formData,
                            delivery: { ...formData.delivery!, format: newFormats },
                          });
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={formData.delivery?.format?.includes(format)}
                            onCheckedChange={() => {}}
                          />
                          <span className="font-medium">{format.toUpperCase()}</span>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="step-4" className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Attach Reports to Email</Label>
                  <Switch
                    checked={formData.delivery?.attachReports}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        delivery: { ...formData.delivery!, attachReports: checked },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Retry on Failure</Label>
                  <Switch
                    checked={formData.configuration?.retryOnFailure}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        configuration: {
                          ...formData.configuration,
                          retryOnFailure: checked,
                        },
                      })
                    }
                  />
                </div>
              </TabsContent>
            </div>
          </Tabs>

          <div className="flex items-center justify-between gap-2 px-6 py-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <div className="flex gap-2">
              {step > 1 && (
                <Button variant="outline" onClick={() => setStep(step - 1)}>
                  Previous
                </Button>
              )}
              {step < 4 ? (
                <Button onClick={() => setStep(step + 1)}>Next</Button>
              ) : (
                <Button onClick={handleSubmit} disabled={createSchedule.isPending}>
                  {createSchedule.isPending ? 'Creating...' : 'Create Schedule'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
