import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft } from "lucide-react";

interface PollHistoryProps {
  onBack: () => void;
}

const PollHistory = ({ onBack }: PollHistoryProps) => {
  const [polls, setPolls] = useState<any[]>([]);
  const [pollResults, setPollResults] = useState<{ [key: string]: any }>({});

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const { data: completedPolls } = await supabase
      .from('polls')
      .select('*')
      .eq('status', 'completed')
      .order('created_at', { ascending: false });

    if (completedPolls) {
      setPolls(completedPolls);

      // Load results for each poll
      const resultsMap: { [key: string]: any } = {};
      for (const poll of completedPolls) {
        const { data: answers } = await supabase
          .from('answers')
          .select('answer')
          .eq('poll_id', poll.id);

        if (answers) {
          const resultMap: { [key: string]: number } = {};
          const options = Array.isArray(poll.options) ? poll.options : [];
          options.forEach((option: string) => {
            resultMap[option] = 0;
          });

          answers.forEach((answer) => {
            if (resultMap[answer.answer] !== undefined) {
              resultMap[answer.answer]++;
            }
          });

          resultsMap[poll.id] = {
            results: resultMap,
            totalVotes: answers.length
          };
        }
      }
      setPollResults(resultsMap);
    }
  };

  const getPercentage = (votes: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((votes / total) * 100);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-3xl font-bold">View Poll History</h1>
      </div>

      <div className="space-y-6">
        {polls.map((poll, pollIndex) => {
          const pollData = pollResults[poll.id];
          if (!pollData) return null;

          return (
            <Card key={poll.id} className="p-6 space-y-4">
              <h3 className="font-semibold">Question {pollIndex + 1}</h3>
              
              <div className="bg-muted p-4 rounded-lg">
                <p className="font-medium">{poll.question}</p>
              </div>

              <div className="space-y-3">
                {(Array.isArray(poll.options) ? poll.options : []).map((option: string, index: number) => {
                  const votes = pollData.results[option] || 0;
                  const percentage = getPercentage(votes, pollData.totalVotes);
                  const isCorrect = poll.correct_answer === option;

                  return (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium">
                            {String.fromCharCode(65 + index)}
                          </span>
                          <span className="font-medium">{option}</span>
                          {isCorrect && (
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
            </Card>
          );
        })}

        {polls.length === 0 && (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No poll history available yet</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default PollHistory;
