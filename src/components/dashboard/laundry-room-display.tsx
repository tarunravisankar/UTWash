'use client';

import type { LaundryRoom as LaundryRoomType, Machine as MachineType, MachineStatus } from '@/lib/laundry-data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import MachineCard from './machine-card';

interface LaundryRoomDisplayProps {
  room: LaundryRoomType;
  onMachineStatusChange: (machineId: string, newStatus: MachineStatus, cycleDuration?: number) => void;
}

export default function LaundryRoomDisplay({ room, onMachineStatusChange }: LaundryRoomDisplayProps) {
  const washers = room.machines.filter(m => m.type === 'washer');
  const dryers = room.machines.filter(m => m.type === 'dryer');

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">{room.name}</CardTitle>
        <CardDescription>Real-time status of all machines.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div>
          <h3 className="text-lg font-semibold font-headline mb-4">Washers</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {washers.map(machine => (
              <MachineCard key={machine.id} machine={machine} laundryRoom={room} onStatusChange={onMachineStatusChange} />
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-lg font-semibold font-headline mb-4">Dryers</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {dryers.map(machine => (
              <MachineCard key={machine.id} machine={machine} laundryRoom={room} onStatusChange={onMachineStatusChange} />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
