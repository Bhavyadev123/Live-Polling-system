import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2 } from "lucide-react";
import PollAnswer from "@/components/PollAnswer";
import PollResults from "@/components/PollResults";
import ChatButton from "@/components/ChatButton";
import { useToast } from "@/hooks/use-toast";

const Student = () => {
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState<string | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [activePoll, setActivePoll] = useState<any>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Check if student is already registered in this session
    const storedStudentId = localStorage.getItem('studentId');
    const storedStudentName = localStorage.getItem('studentName');
    
    if (storedStudentId && storedStudentName) {
      setStudentId(storedStudentId);
      setStudentName(storedStudentName);
      setIsRegistered(true);
    }
  }, []);

  useEffect(() => {
    if (!isRegistered) return;

    // Check for active poll
    checkActivePoll();

    // Subscribe to poll changes
    const channel = supabase
      .channel('student-polls-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'polls'
        },
        () => {
          checkActivePoll();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isRegistered, studentId]);

  const checkActivePoll = async () => {
    const { data: polls } = await supabase
      .from('polls')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);

    if (polls && polls.length > 0) {
      setActivePoll(polls[0]);
      
      // Check if student has already answered
      if (studentId) {
        const { data: answer } = await supabase
          .from('answers')
          .select('*')
          .eq('poll_id', polls[0].id)
          .eq('student_id', studentId)
          .single();

        setHasAnswered(!!answer);
      }
    } else {
      setActivePoll(null);
      setHasAnswered(false);
    }
  };

  const handleRegister = async () => {
    if (!studentName.trim()) {
      toast({
        title: "Error",
        description: "Please enter your name",
        variant: "destructive",
      });
      return;
    }

    // Generate a unique session ID for this tab
    const sessionId = `${Date.now()}-${Math.random().toString(36).substring(7)}`;
    
    const { data, error } = await supabase
      .from('students')
      .insert([{ name: studentName, session_id: sessionId }])
      .select()
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Failed to register. Please try again.",
        variant: "destructive",
      });
      return;
    }

    if (data) {
      localStorage.setItem('studentId', data.id);
      localStorage.setItem('studentName', studentName);
      setStudentId(data.id);
      setIsRegistered(true);
      toast({
        title: "Success",
        description: "You have been registered successfully!",
      });
    }
  };

  if (!isRegistered) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 space-y-6 animate-fade-in">
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Interval Poll</span>
            </div>
          </div>

          <div className="text-center space-y-3">
            <h1 className="text-3xl font-bold">Let's Get Started</h1>
            <p className="text-muted-foreground">
              If you're a student, you'll be able to submit your answers, participate in live polls, and see how your responses compare with your classmates
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Enter your Name</label>
              <Input
                placeholder="Rahul Bajaj"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleRegister()}
              />
            </div>

            <Button className="w-full" size="lg" onClick={handleRegister}>
              Continue
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="text-sm font-medium text-primary">Interval Poll</span>
        </div>

        <Card className="p-6 md:p-8 space-y-6 animate-fade-in">
          {activePoll ? (
            hasAnswered ? (
              <PollResults pollId={activePoll.id} isTeacher={false} />
            ) : (
              <PollAnswer
                poll={activePoll}
                studentId={studentId!}
                onAnswerSubmitted={() => setHasAnswered(true)}
              />
            )
          ) : (
            <div className="text-center py-12 space-y-4">
              <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto" />
              <div>
                <h2 className="text-2xl font-bold mb-2">Wait for the teacher to ask questions..</h2>
                <p className="text-muted-foreground">
                  The poll will appear here once the teacher starts a new question
                </p>
              </div>
            </div>
          )}
        </Card>

        <ChatButton userType="student" userName={studentName} />
      </div>
    </div>
  );
};

export default Student;
