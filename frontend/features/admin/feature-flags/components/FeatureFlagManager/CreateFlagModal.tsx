/**
 * Create Feature Flag Modal
 * Form for creating new feature flags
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
import { useCreateFeatureFlag } from '../../hooks/use-feature-flags';
import { FlagType, RolloutType } from '../../../types';

const createFlagSchema = z.object({
  key: z.string().min(2).regex(/^[a-z0-9-_]+$/, 'Only lowercase letters, numbers, hyphens, and underscores allowed'),
  name: z.string().min(2),
  description: z.string().optional(),
  type: z.nativeEnum(FlagType),
  enabled: z.boolean(),
  rolloutType: z.nativeEnum(RolloutType),
  rolloutPercentage: z.number().min(0).max(100).optional(),
  tags: z.string().optional(),
});

type CreateFlagFormData = z.infer<typeof createFlagSchema>;

interface CreateFlagModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateFlagModal({ open, onClose }: CreateFlagModalProps) {
  const createFlag = useCreateFeatureFlag();

  const form = useForm<CreateFlagFormData>({
    resolver: zodResolver(createFlagSchema),
    defaultValues: {
      key: '',
      name: '',
      description: '',
      type: FlagType.BOOLEAN,
      enabled: false,
      rolloutType: RolloutType.ALL,
      rolloutPercentage: 100,
      tags: '',
    },
  });

  const rolloutType = form.watch('rolloutType');

  const onSubmit = async (data: CreateFlagFormData) => {
    const tags = data.tags ? data.tags.split(',').map(t => t.trim()) : [];

    await createFlag.mutateAsync({
      key: data.key,
      name: data.name,
      description: data.description,
      type: data.type,
      enabled: data.enabled,
      rolloutStrategy: {
        type: data.rolloutType,
        percentage: data.rolloutType === RolloutType.PERCENTAGE ? data.rolloutPercentage : undefined,
      },
      targeting: {
        rules: [],
        defaultValue: false,
      },
      tags,
      createdBy: '', // Will be set by backend
      updatedBy: '', // Will be set by backend
      createdAt: '', // Will be set by backend
      updatedAt: '', // Will be set by backend
      id: '', // Will be set by backend
      value: undefined,
    });

    form.reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Feature Flag</DialogTitle>
          <DialogDescription>
            Create a new feature flag to control feature rollout
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Key</FormLabel>
                    <FormControl>
                      <Input placeholder="new-feature" {...field} />
                    </FormControl>
                    <FormDescription>
                      Unique identifier (lowercase, hyphens allowed)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="New Feature" {...field} />
                    </FormControl>
                    <FormDescription>Display name</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What does this flag control?"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={FlagType.BOOLEAN}>Boolean</SelectItem>
                        <SelectItem value={FlagType.STRING}>String</SelectItem>
                        <SelectItem value={FlagType.NUMBER}>Number</SelectItem>
                        <SelectItem value={FlagType.JSON}>JSON</SelectItem>
                      </SelectContent>
                    </Select>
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
                        Enable this flag immediately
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
            </div>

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
              <Button type="submit" disabled={createFlag.isPending}>
                {createFlag.isPending ? 'Creating...' : 'Create Flag'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
