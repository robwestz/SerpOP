/**
 * Edit Feature Flag Modal
 * Form for editing existing feature flags
 */

'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useUpdateFeatureFlag } from '../../hooks/use-feature-flags';
import { FeatureFlag, FlagType, RolloutType } from '../../../types';

const editFlagSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  enabled: z.boolean(),
  rolloutType: z.nativeEnum(RolloutType),
  rolloutPercentage: z.number().min(0).max(100).optional(),
  tags: z.string().optional(),
});

type EditFlagFormData = z.infer<typeof editFlagSchema>;

interface EditFlagModalProps {
  flag: FeatureFlag;
  open: boolean;
  onClose: () => void;
}

export function EditFlagModal({ flag, open, onClose }: EditFlagModalProps) {
  const updateFlag = useUpdateFeatureFlag();

  const form = useForm<EditFlagFormData>({
    resolver: zodResolver(editFlagSchema),
    defaultValues: {
      name: flag.name,
      description: flag.description,
      enabled: flag.enabled,
      rolloutType: flag.rolloutStrategy.type,
      rolloutPercentage: flag.rolloutStrategy.percentage || 100,
      tags: flag.tags.join(', '),
    },
  });

  const rolloutType = form.watch('rolloutType');

  const onSubmit = async (data: EditFlagFormData) => {
    const tags = data.tags ? data.tags.split(',').map(t => t.trim()) : [];

    await updateFlag.mutateAsync({
      flagId: flag.id,
      data: {
        name: data.name,
        description: data.description,
        enabled: data.enabled,
        rolloutStrategy: {
          type: data.rolloutType,
          percentage: data.rolloutType === RolloutType.PERCENTAGE ? data.rolloutPercentage : undefined,
        },
        tags,
      },
    });

    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Feature Flag</DialogTitle>
          <DialogDescription>
            Update feature flag settings for {flag.key}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="enabled"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Enabled</FormLabel>
                    <FormDescription>
                      Enable or disable this flag
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="rolloutType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rollout Strategy</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={RolloutType.ALL}>All Users</SelectItem>
                        <SelectItem value={RolloutType.PERCENTAGE}>Percentage</SelectItem>
                        <SelectItem value={RolloutType.USER_IDS}>Specific Users</SelectItem>
                        <SelectItem value={RolloutType.TENANT_IDS}>Specific Tenants</SelectItem>
                        <SelectItem value={RolloutType.GRADUAL}>Gradual Rollout</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {rolloutType === RolloutType.PERCENTAGE && (
                <FormField
                  control={form.control}
                  name="rolloutPercentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rollout Percentage</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormDescription>0-100%</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags</FormLabel>
                  <FormControl>
                    <Input placeholder="feature, beta, experimental" {...field} />
                  </FormControl>
                  <FormDescription>Comma-separated tags</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateFlag.isPending}>
                {updateFlag.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
