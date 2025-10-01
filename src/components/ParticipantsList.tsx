import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, UserMinus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ParticipantsListProps {
  onBack: () => void;
}

const ParticipantsList = ({ onBack }: ParticipantsListProps) => {
  const [students, setStudents] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    loadStudents();

    // Subscribe to student changes
    const channel = supabase
      .channel('students-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'students'
        },
        () => {
          loadStudents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadStudents = async () => {
    const { data } = await supabase
      .from('students')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setStudents(data);
    }
  };

  const removeStudent = async (studentId: string) => {
    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', studentId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to remove student",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: "Student removed successfully",
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-3xl font-bold">Participants</h1>
      </div>

      <Card className="divide-y">
        {students.map((student, index) => (
          <div key={student.id} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-muted-foreground">
                {index + 1}.
              </span>
              <span className="font-medium">{student.name}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeStudent(student.id)}
              className="text-destructive hover:text-destructive"
            >
              <UserMinus className="w-4 h-4 mr-2" />
              Kick out
            </Button>
          </div>
        ))}

        {students.length === 0 && (
          <div className="p-12 text-center text-muted-foreground">
            No students have joined yet
          </div>
        )}
      </Card>
    </div>
  );
};

export default ParticipantsList;
