import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";

interface PollResultsProps {
  pollId: string;
  isTeacher: boolean;
}

const PollResults = ({ pollId, isTeacher }: PollResultsProps) => {
  const [poll, setPoll] = useState<any>(null);
  const [results, setResults] = useState<{ [key: string]: number }>({});
  const [totalVotes, setTotalVotes] = useState(0);

  useEffect(() => {
    loadResults();

    // Subscribe to answer changes for real-time updates
    const channel = supabase
      .channel('answers-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'answers',
          filter: `poll_id=eq.${pollId}`
        },
        () => {
          loadResults();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pollId]);

  const loadResults = async () => {
    // Get poll details
    const { data: pollData } = await supabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .single();

    if (pollData) {
      setPoll(pollData);

      // Get answers
      const { data: answers } = await supabase
        .from('answers')
        .select('answer')
        .eq('poll_id', pollId);

      if (answers) {
        const resultMap: { [key: string]: number } = {};
        const options = Array.isArray(pollData.options) ? pollData.options : [];
        options.forEach((option: string) => {
          resultMap[option] = 0;
        });

        answers.forEach((answer) => {
          if (resultMap[answer.answer] !== undefined) {
            resultMap[answer.answer]++;
          }
        });

        setResults(resultMap);
        setTotalVotes(answers.length);
      }
    }
  };

  if (!poll) return null;

  const getPercentage = (votes: number) => {
    if (totalVotes === 0) return 0;
    return Math.round((votes / totalVotes) * 100);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold mb-2">Question</h2>
        <div className="bg-muted p-4 rounded-lg">
          <p className="font-medium">{poll.question}</p>
        </div>
      </div>

      <div className="space-y-4">
        {(Array.isArray(poll.options) ? poll.options : []).map((option: string, index: number) => {
          const votes = results[option] || 0;
          const percentage = getPercentage(votes);
          const isCorrect = poll.correct_answer === option;

          return (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="font-medium">{option}</span>
                  {isCorrect && isTeacher && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                      Correct
                    </span>
                  )}
                </div>
                <span className="text-sm font-bold">{percentage}%</span>
              </div>
              <Progress value={percentage} className="h-3" />
            </div>
          );
        })}
      </div>

      {!isTeacher && (
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Wait for the teacher to ask a new question..
          </p>
        </div>
      )}
    </div>
  );
};

export default PollResults;
