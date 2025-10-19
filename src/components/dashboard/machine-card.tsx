'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import type { Machine, MachineStatus, LaundryRoom } from '@/lib/laundry-data';
import { BellRing, Shirt, WashingMachine, MoreVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import CycleFinishedDialog from './cycle-finished-dialog';


interface MachineCardProps {
  machine: Machine;
  laundryRoom: LaundryRoom;
  onStatusChange: (machineId: string, status: MachineStatus, cycleDuration?: number) => void;
}

const RESERVATION_TIMEOUT = 15 * 60 * 1000; // 15 minutes

const statusConfig: Record<MachineStatus, { label: string; className: string }> = {
  available: { label: 'Available', className: 'bg-green-500 hover:bg-green-500/90 text-white border-transparent' },
  'in-use': { label: 'In Use', className: 'bg-primary hover:bg-primary/90 text-primary-foreground border-transparent' },
  reserved: { label: 'Reserved', className: 'bg-accent hover:bg-accent/90 text-accent-foreground border-transparent' },
  finished: { label: 'Finished', className: 'bg-blue-500 hover:bg-blue-500/90 text-white border-transparent' },
  'out-of-order': { label: 'Out of Order', className: 'bg-destructive hover:bg-destructive/90 text-destructive-foreground border-transparent' },
};


const formatTime = (ms: number): string => {
  if (ms <= 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
};

export default function MachineCard({ machine, laundryRoom, onStatusChange }: MachineCardProps) {
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const [remainingTime, setRemainingTime] = useState<number>(0);
  const [reservationTime, setReservationTime] = useState<number>(0);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showFinishedDialog, setShowFinishedDialog] = useState(false);

  const userReservedWashers = laundryRoom.machines.filter(
    (m) => m.type === 'washer' && m.status === 'reserved' && m.user === currentUser?.email
  ).length;

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;

    if (machine.status === 'in-use' && machine.cycleEnd) {
      const updateRemainingTime = () => {
        const timeLeft = machine.cycleEnd! - Date.now();
        if (timeLeft > 0) {
          setRemainingTime(timeLeft);
        } else {
          setRemainingTime(0);
          clearInterval(interval);
          if (currentUser && machine.user === currentUser.email) {
            onStatusChange(machine.id, 'finished');
            setShowFinishedDialog(true);
          }
        }
      };

      updateRemainingTime();
      interval = setInterval(updateRemainingTime, 1000);
    } else if (machine.status === 'reserved' && machine.reservationTime) {
      const updateReservationTime = () => {
        const timePassed = Date.now() - machine.reservationTime!;
        const timeLeft = RESERVATION_TIMEOUT - timePassed;
        if (timeLeft > 0) {
          setReservationTime(timeLeft);
        } else {
          setReservationTime(0);
          clearInterval(interval);
          onStatusChange(machine.id, 'available');
          toast({
            title: 'Reservation Expired',
            description: `Reservation for machine ${machine.name} has expired.`,
            variant: 'destructive',
          });
        }
      };
      updateReservationTime();
      interval = setInterval(updateReservationTime, 1000);
    } else {
      setRemainingTime(0);
      setReservationTime(0);
    }

    return () => clearInterval(interval);
  }, [machine, currentUser, onStatusChange, toast]);

  const config = statusConfig[machine.status];
  
  const handleNotify = () => {
    toast({
      title: 'Notification Set!',
      description: `We'll let you know when machine ${machine.name} is available.`,
    });
  };
  
  const handleReserveClick = () => {
    if (machine.type === 'dryer') {
      handleReserve();
      return;
    }

    if (userReservedWashers >= 2) {
      toast({
        variant: "destructive",
        title: "Reservation Limit Reached",
        description: "You can only reserve a maximum of 2 washers at a time.",
      });
      return;
    }

    if (userReservedWashers === 1) {
      setShowConfirmation(true);
    } else {
      handleReserve();
    }
  };

  const handleReserve = () => {
    onStatusChange(machine.id, 'reserved');
    toast({
      title: 'Machine Reserved!',
      description: `You have 15 minutes to start your cycle on machine ${machine.name}.`,
    });
  };

  const handleStartCycle = () => {
    onStatusChange(machine.id, 'in-use', machine.cycleDuration);
  };
  
  const handleCancelReservation = () => {
    onStatusChange(machine.id, 'available');
    toast({
      title: 'Reservation Cancelled',
      description: `Your reservation for machine ${machine.name} has been cancelled.`,
    });
  };

  const handleReportBroken = () => {
    onStatusChange(machine.id, 'out-of-order');
    toast({
      variant: 'destructive',
      title: 'Machine Reported',
      description: `Machine ${machine.name} has been reported as out of order.`,
    });
  };

  const isCurrentUserMachine = machine.user === currentUser?.email;
  const machineName = `${machine.type.charAt(0).toUpperCase() + machine.type.slice(1)} ${machine.name.split(' ').pop()}`;

  const renderActions = () => {
    let mainAction: React.ReactNode;

    switch (machine.status) {
      case 'available':
        mainAction = <Button className="w-full" onClick={handleReserveClick}>Reserve</Button>;
        break;
      case 'reserved':
        if (isCurrentUserMachine) {
          mainAction = (
            <div className="w-full space-y-2">
              <Button className="w-full" onClick={handleStartCycle}>Start Cycle</Button>
              <Button className="w-full" variant="outline" size="sm" onClick={handleCancelReservation}>Cancel Reservation</Button>
            </div>
          );
        } else {
          mainAction = <Button className="w-full" disabled>Reserved</Button>;
        }
        break;
      case 'in-use':
         if (isCurrentUserMachine) {
          mainAction = <Button className="w-full" variant="secondary" onClick={() => onStatusChange(machine.id, 'finished')}>Mark Complete</Button>;
        } else {
          mainAction = <Button className="w-full" variant="secondary" disabled>In Use</Button>;
        }
        break;
      case 'finished':
        mainAction = <Button className="w-full" variant="outline" onClick={() => onStatusChange(machine.id, 'available')}>Clear Machine</Button>;
        break;
      case 'out-of-order':
        return <Button className="w-full" variant="ghost" disabled>Unavailable</Button>;
      default:
        return null;
    }

    return (
      <div className="flex w-full items-center gap-2">
        <div className="flex-grow">{mainAction}</div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="flex-shrink-0">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleReportBroken} className="text-destructive">
              Report as broken
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  const renderContent = () => {
    switch (machine.status) {
      case 'in-use':
        return (
          <>
            <div className="text-4xl font-bold font-headline text-primary tabular-nums">{formatTime(remainingTime)}</div>
            <p className="text-xs text-muted-foreground">Used by: {machine.user}</p>
          </>
        );
      case 'reserved':
        return (
          <>
            <div className="text-2xl font-bold font-headline text-accent-foreground tabular-nums">{formatTime(reservationTime)}</div>
            <p className="text-xs text-muted-foreground">Reserved by {machine.user}</p>
          </>
        );
      case 'finished':
        return <p className="text-sm text-blue-600 font-semibold">Cycle Complete!</p>;
      default:
        return <div className="h-10"></div>; // Placeholder for consistent height
    }
  }

  return (
    <>
      <Card className={cn("flex flex-col justify-between transition-all duration-300 hover:shadow-md", machine.status === 'out-of-order' && "opacity-60 bg-muted")}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between">
            <span className="font-headline capitalize">{machineName}</span>
            <Badge className={cn(config.className)}>{config.label}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-grow flex flex-col items-center justify-center text-center py-4">
          {machine.type === 'washer' ? <WashingMachine size={64} className="text-muted-foreground mb-4" /> : <Shirt size={64} className="text-muted-foreground mb-4" />}
          {renderContent()}
        </CardContent>
        <CardFooter className="flex flex-col gap-2 pt-4">
          {renderActions()}
          {(machine.status === 'in-use' || machine.status === 'reserved') && !isCurrentUserMachine && (
            <Button variant="link" size="sm" className="text-accent-foreground/70 h-auto p-1" onClick={handleNotify}>
              <BellRing className="mr-2 h-4 w-4" /> Notify me when free
            </Button>
          )}
        </CardFooter>
      </Card>
      <AlertDialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reserve a second washer?</AlertDialogTitle>
            <AlertDialogDescription>
              You already have one washer reserved. Are you sure you want to reserve another one?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              handleReserve();
              setShowConfirmation(false);
            }}>
              Yes, Reserve
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <CycleFinishedDialog
        open={showFinishedDialog}
        onOpenChange={setShowFinishedDialog}
        machineName={machineName}
        machineType={machine.type}
        onAcknowledge={() => onStatusChange(machine.id, 'available')}
      />
    </>
  );
}
