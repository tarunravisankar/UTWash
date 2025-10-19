import { useState, useEffect } from "react";
import { db } from "../firebase";
import { doc, updateDoc, collection, addDoc } from "firebase/firestore";
import { Card, CardContent, CardFooter, CardHeader } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import { WashingMachine, Wind, Clock, CheckCircle2, XCircle, Bell } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

interface MachineCardProps {
  machine: {
    id: string;
    machine_number: number;
    type: "washer" | "dryer";
    status: "available" | "in-use" | "reserved" | "out-of-order";
    current_user_id: string | null;
    cycle_end_time: string | null;
  };
  userId?: string;
}

const MachineCard = ({ machine, userId }: MachineCardProps) => {
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [showReserveDialog, setShowReserveDialog] = useState(false);
  const [showStartDialog, setShowStartDialog] = useState(false);
  const [cycleDuration, setCycleDuration] = useState(30);
  const [loading, setLoading] = useState(false);

  const isUserMachine = machine.current_user_id === userId;

  useEffect(() => {
    if (machine.cycle_end_time) {
      const interval = setInterval(() => {
        const now = new Date().getTime();
        const end = new Date(machine.cycle_end_time!).getTime();
        const diff = end - now;

        if (diff <= 0) {
          setTimeRemaining("Complete");
        } else {
          const minutes = Math.floor(diff / 60000);
          const seconds = Math.floor((diff % 60000) / 1000);
          setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, "0")}`);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [machine.cycle_end_time]);

  const handleReserve = async () => {
    setLoading(true);
    try {
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 min reservation

      // Add reservation to Firebase
      await addDoc(collection(db, "reservations"), {
        machine_id: machine.id,
        user_id: userId!,
        expires_at: expiresAt.toISOString(),
      });

      // Update machine status
      await updateDoc(doc(db, "machines", machine.id), {
        status: "reserved",
        current_user_id: userId
      });

      toast.success("Machine reserved for 10 minutes");
      setShowReserveDialog(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to reserve machine");
    } finally {
      setLoading(false);
    }
  };

  const handleStartCycle = async () => {
    setLoading(true);
    try {
      const cycleEndTime = new Date();
      cycleEndTime.setMinutes(cycleEndTime.getMinutes() + cycleDuration);

      await updateDoc(doc(db, "machines", machine.id), {
        status: "in-use",
        current_user_id: userId,
        cycle_end_time: cycleEndTime.toISOString(),
      });

      // Log usage for analytics
      await addDoc(collection(db, "usage_logs"), {
        machine_id: machine.id,
        user_id: userId,
        started_at: new Date().toISOString(),
        day_of_week: new Date().getDay(),
        hour_of_day: new Date().getHours(),
      });

      toast.success(`Cycle started! ${cycleDuration} minutes`);
      setShowStartDialog(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to start cycle");
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      await updateDoc(doc(db, "machines", machine.id), {
        status: "available",
        current_user_id: null,
        cycle_end_time: null,
      });

      toast.success("Machine marked as complete!");
    } catch (error: any) {
      toast.error(error.message || "Failed to complete cycle");
    } finally {
      setLoading(false);
    }
  };

  const handleNotifyMe = async () => {
    try {
      await addDoc(collection(db, "notifications"), {
        user_id: userId!,
        machine_id: machine.id,
        room_id: machine.id,
      });

      toast.success("You'll be notified when this machine is available");
    } catch (error: any) {
      toast.error(error.message || "Failed to set notification");
    }
  };

  const getStatusColor = () => {
    switch (machine.status) {
      case "available":
        return "success";
      case "reserved":
        return "warning";
      case "in-use":
        return "danger";
      case "out-of-order":
        return "secondary";
      default:
        return "secondary";
    }
  };

  return (
    <>
      <Card className="overflow-hidden hover:shadow-lg transition-all duration-300">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {machine.type === "washer" ? (
                <WashingMachine className="h-5 w-5 text-primary" />
              ) : (
                <Wind className="h-5 w-5 text-primary" />
              )}
              <span className="font-semibold">
                {machine.type === "washer" ? "Washer" : "Dryer"} #{machine.machine_number}
              </span>
            </div>
            <Badge variant={getStatusColor() as any}>{machine.status}</Badge>
          </div>
        </CardHeader>

        <CardContent className="pb-3">
          {machine.status === "in-use" && timeRemaining && (
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              <span className="font-mono">{timeRemaining}</span>
            </div>
          )}
          {machine.status === "available" && (
            <p className="text-sm text-muted-foreground">Ready to use</p>
          )}
          {machine.status === "reserved" && !isUserMachine && (
            <p className="text-sm text-muted-foreground">Reserved by another user</p>
          )}
        </CardContent>

        <CardFooter className="flex gap-2">
          {machine.status === "available" && (
            <>
              <Button
                size="sm"
                variant="default"
                className="flex-1"
                onClick={() => setShowStartDialog(true)}
              >
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Start
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => setShowReserveDialog(true)}
              >
                Reserve
              </Button>
            </>
          )}
          {machine.status === "reserved" && isUserMachine && (
            <Button
              size="sm"
              variant="default"
              className="flex-1"
              onClick={() => setShowStartDialog(true)}
            >
              Check In
            </Button>
          )}
          {machine.status === "in-use" && isUserMachine && (
            <Button
              size="sm"
              variant="default"
              className="flex-1"
              onClick={handleComplete}
              disabled={loading}
            >
              Mark Complete
            </Button>
          )}
          {machine.status === "in-use" && !isUserMachine && (
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={handleNotifyMe}
            >
              <Bell className="h-4 w-4 mr-1" />
              Notify Me
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Reserve Dialog */}
      <Dialog open={showReserveDialog} onOpenChange={setShowReserveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reserve Machine</DialogTitle>
            <DialogDescription>
              Reserve this {machine.type} for 10 minutes. You must check in within this time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReserveDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleReserve} disabled={loading}>
              Confirm Reservation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Start Cycle Dialog */}
      <Dialog open={showStartDialog} onOpenChange={setShowStartDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Laundry Cycle</DialogTitle>
            <DialogDescription>
              How long will your {machine.type === "washer" ? "wash" : "dry"} cycle take?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              min={10}
              max={90}
              value={cycleDuration}
              onChange={(e) => setCycleDuration(parseInt(e.target.value))}
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStartDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleStartCycle} disabled={loading}>
              Start Cycle
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MachineCard;
