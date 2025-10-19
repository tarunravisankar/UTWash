'use client';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';

interface CycleFinishedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  machineName: string;
  machineType: 'washer' | 'dryer';
  onAcknowledge: () => void;
}

export default function CycleFinishedDialog({
  open,
  onOpenChange,
  machineName,
  machineType,
  onAcknowledge,
}: CycleFinishedDialogProps) {
  
  const handleAcknowledge = () => {
    onAcknowledge();
    onOpenChange(false);
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md text-center">
        <AlertDialogHeader>
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 className="h-16 w-16 text-primary animate-in fade-in-0 slide-in-from-top-5 duration-500" />
          </div>
          <AlertDialogTitle className="text-2xl font-bold font-headline">
            Cycle Complete!
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base text-muted-foreground">
            Your {machineType}'s cycle on{' '}
            <span className="font-semibold text-foreground">{machineName}</span> is
            finished. Please retrieve your items.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center">
          <AlertDialogAction asChild>
            <Button onClick={handleAcknowledge} className="w-full">
              Got it
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
