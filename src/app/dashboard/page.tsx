"use client";

import { useEffect, useState, useMemo } from "react";
import { Clock, Users, Waves } from "lucide-react";
import { getLaundryRooms, seedDatabase, LaundryRoom } from "@/lib/laundry-data";
import LaundryRoomDisplay from "@/components/dashboard/laundry-room-display";
import StatsCard from "@/components/dashboard/stats-card";
import { Button } from "@/components/ui/button";
import { useUser } from "@/firebase";
import { updateMachineStatusInDB, MachineStatus } from "@/lib/laundry-data";
import BusyHoursChart from "@/components/dashboard/busy-hours-chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const JESTER_WEST_PREFIX = 'jester_west_';

export default function Dashboard() {
  const { user } = useUser();
  const [laundryRooms, setLaundryRooms] = useState<LaundryRoom[]>([]);
  const [selectedHallId, setSelectedHallId] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  
  const jesterWestFloors = useMemo(() => 
    laundryRooms.filter(room => room.id.startsWith(JESTER_WEST_PREFIX)),
    [laundryRooms]
  );
  
  const residenceHalls = useMemo(() => {
    const halls = laundryRooms
      .filter(room => !room.id.startsWith(JESTER_WEST_PREFIX))
      .map(room => ({ id: room.id, name: room.name }));
    if (jesterWestFloors.length > 0) {
      halls.push({ id: 'jester_west', name: 'Jester West' });
    }
    return halls.sort((a, b) => a.name.localeCompare(b.name));
  }, [laundryRooms, jesterWestFloors]);

  useEffect(() => {
    const unsubscribe = getLaundryRooms((rooms) => {
      setLaundryRooms(rooms);
      if (!selectedHallId && rooms.length > 0) {
        const initialHall = 'jester_west';
        setSelectedHallId(initialHall);
        const jesterFloors = rooms.filter(r => r.id.startsWith(JESTER_WEST_PREFIX));
        if (jesterFloors.length > 0) {
            setSelectedRoomId(jesterFloors[0].id);
        }
      }
    });

    return () => {
      // Unsubscribe logic for real-time listener if applicable
    };
  }, [selectedHallId]);

  const handleHallChange = (hallId: string) => {
    setSelectedHallId(hallId);
    if (hallId === 'jester_west') {
      if (jesterWestFloors.length > 0) {
        setSelectedRoomId(jesterWestFloors[0].id);
      }
    } else {
      setSelectedRoomId(hallId);
    }
  };
  
  const handleMachineStatusChange = (machineId: string, newStatus: MachineStatus, cycleDuration?: number) => {
    if (selectedRoomId && user?.email) {
      updateMachineStatusInDB(selectedRoomId, machineId, newStatus, user.email, cycleDuration);
    }
  };

  const selectedRoom = laundryRooms.find(room => room.id === selectedRoomId);
  
  const chartDataKey = selectedRoom ? selectedRoom.id + (selectedRoom.name || '') : 'default';

  if (laundryRooms.length === 0 || !selectedRoom) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="mb-4 text-lg">Loading laundry room data...</p>
        <p className="mb-4 text-sm text-muted-foreground">If the data doesn't load, you may need to seed the database.</p>
        <Button onClick={seedDatabase}>Seed Database</Button>
      </div>
    );
  }

  const totalMachines = selectedRoom.machines.length;
  const availableMachines = selectedRoom.machines.filter(m => m.status === 'available').length;
  const busyMachines = selectedRoom.machines.filter(m => m.status === 'in-use').length;
  const usagePercentage = totalMachines > 0 ? Math.round((busyMachines / totalMachines) * 100) : 0;
  
  const avgWaitTime = usagePercentage > 75 ? 15 : 0;

  return (
    <div className="grid gap-6 md:gap-8">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Select a Laundry Room</CardTitle>
           <CardDescription>Choose your residence hall to see machine availability.</CardDescription>
        </CardHeader>
        <div className="p-6 pt-0 flex flex-wrap gap-4">
          <Select value={selectedHallId || ''} onValueChange={handleHallChange}>
            <SelectTrigger className="w-full md:w-[300px]">
              <SelectValue placeholder="Select a residence hall..." />
            </SelectTrigger>
            <SelectContent>
              {residenceHalls.map(hall => (
                <SelectItem key={hall.id} value={hall.id}>{hall.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {selectedHallId === 'jester_west' && jesterWestFloors.length > 0 && (
            <Select value={selectedRoomId || ''} onValueChange={(id) => setSelectedRoomId(id)}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Select a floor..." />
              </SelectTrigger>
              <SelectContent>
                {jesterWestFloors.map(floor => (
                  <SelectItem key={floor.id} value={floor.id}>
                    Floor {floor.name.split('Floor ')[1]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </Card>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-1 grid gap-4">
          <StatsCard
            title="Average Wait Time"
            value={`${avgWaitTime} min`}
            icon={<Clock className="h-5 w-5 text-muted-foreground" />}
            description="Estimated time for a free machine"
          />
          <StatsCard
            title="Machines in Use"
            value={`${busyMachines} / ${totalMachines}`}
            icon={<Users className="h-5 w-5 text-muted-foreground" />}
            description={`${usagePercentage}% usage`}
          />
        </div>
        <div className="lg:col-span-2">
            <BusyHoursChart key={chartDataKey} />
        </div>
      </div>
      
      <LaundryRoomDisplay room={selectedRoom} onMachineStatusChange={handleMachineStatusChange} />
      <div className="flex justify-center">
        <Button onClick={seedDatabase} variant="outline" className="mt-4">Seed/Reset Database</Button>
      </div>
    </div>
  );
}
