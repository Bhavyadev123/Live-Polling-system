import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Clock, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PollAnswerProps {
  poll: any;
  studentId: string;
  onAnswerSubmitted: () => void;
}

const PollAnswer = ({ poll, studentId, onAnswerSubmitted }: PollAnswerProps) => {
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(poll.time_limit);
  const [participantCount, setParticipantCount] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    // Timer
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Get participant count
    const getParticipantCount = async () => {
      const { count } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true });
      setParticipantCount(count || 0);
    };

    getParticipantCount();
  }, []);

  const handleAutoSubmit = async () => {
    if (!selectedAnswer) return;
    await submitAnswer();
  };

  const submitAnswer = async () => {
    if (!selectedAnswer) {
      toast({
        title: "Error",
        description: "Please select an answer",
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from('answers')
      .insert([
        {
          poll_id: poll.id,
          student_id: studentId,
          answer: selectedAnswer,
        }
      ]);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to submit answer",
        variant: "destructive",
      });
      return;
    }

    // Check if all students have answered
    const { data: students } = await supabase.from('students').select('id');
    const { data: answers } = await supabase
      .from('answers')
      .select('student_id')
      .eq('poll_id', poll.id);

    if (students && answers && students.length === answers.length) {
      // Mark poll as completed
      await supabase
        .from('polls')
        .update({ status: 'completed' })
        .eq('id', poll.id);
    }

    toast({
      title: "Success",
      description: "Answer submitted successfully!",
    });
    onAnswerSubmitted();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Question 1</span>
          </div>
          <div className="flex items-center gap-2 text-destructive">
            <Clock className="w-4 h-4" />
            <span className="font-mono font-bold">{formatTime(timeLeft)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-primary/10 px-3 py-1 rounded-full">
          <Users className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary">{participantCount}</span>
        </div>
      </div>

      <div className="bg-muted p-4 rounded-lg">
        <p className="font-medium">{poll.question}</p>
      </div>

      <RadioGroup value={selectedAnswer} onValueChange={setSelectedAnswer}>
        <div className="space-y-3">
          {poll.options.map((option: string, index: number) => (
            <div
              key={index}
              className="flex items-center space-x-3 p-4 border-2 rounded-lg cursor-pointer hover:border-primary transition-colors"
            >
              <RadioGroupItem value={option} id={`option-${index}`} />
              <Label
                htmlFor={`option-${index}`}
                className="flex-1 cursor-pointer font-medium"
              >
                {option}
              </Label>
            </div>
          ))}
        </div>
      </RadioGroup>

      <div className="flex justify-center">
        <Button size="lg" onClick={submitAnswer} disabled={!selectedAnswer || timeLeft === 0}>
          Submit
        </Button>
      </div>
    </div>
  );
};

export default PollAnswer;
