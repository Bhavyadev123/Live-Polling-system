import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, Plus, Clock, Users } from "lucide-react";
import PollCreationForm from "@/components/PollCreationForm";
import PollResults from "@/components/PollResults";
import ChatButton from "@/components/ChatButton";
import PollHistory from "@/components/PollHistory";
import ParticipantsList from "@/components/ParticipantsList";

const Teacher = () => {
  const [showPollForm, setShowPollForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [activePoll, setActivePoll] = useState<any>(null);
  const [canCreatePoll, setCanCreatePoll] = useState(true);

  useEffect(() => {
    // Check for active poll on mount
    checkActivePoll();

    // Subscribe to poll changes
    const channel = supabase
      .channel('polls-changes')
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
  }, []);

  const checkActivePoll = async () => {
    const { data: polls } = await supabase
      .from('polls')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1);

    if (polls && polls.length > 0) {
      setActivePoll(polls[0]);
      setCanCreatePoll(false);
      setShowPollForm(false);
    } else {
      // Check if all students have answered the latest poll
      const { data: latestPoll } = await supabase
        .from('polls')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

      if (latestPoll && latestPoll.length > 0 && latestPoll[0].status === 'completed') {
        const { data: students } = await supabase.from('students').select('id');
        const { data: answers } = await supabase
          .from('answers')
          .select('student_id')
          .eq('poll_id', latestPoll[0].id);

        const allAnswered = students && answers && students.length === answers.length;
        setCanCreatePoll(allAnswered || students?.length === 0);
      } else {
        setCanCreatePoll(true);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-primary">Interval Poll</span>
          </div>
          {!showHistory && !showParticipants && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowHistory(true);
                  setShowParticipants(false);
                }}
              >
                <Clock className="w-4 h-4 mr-2" />
                View Poll History
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowParticipants(true);
                  setShowHistory(false);
                }}
              >
                <Users className="w-4 h-4 mr-2" />
                Participants
              </Button>
            </div>
          )}
        </div>

        {showHistory ? (
          <PollHistory onBack={() => setShowHistory(false)} />
        ) : showParticipants ? (
          <ParticipantsList onBack={() => setShowParticipants(false)} />
        ) : (
          <>
            <Card className="p-6 md:p-8 space-y-6 animate-fade-in">
              <div>
                <h1 className="text-3xl font-bold mb-2">Let's Get Started</h1>
                <p className="text-muted-foreground">
                  you'll have the ability to create and manage polls, ask questions, and monitor your students' responses in real-time.
                </p>
              </div>

              {showPollForm ? (
                <PollCreationForm
                  onSuccess={() => {
                    setShowPollForm(false);
                    checkActivePoll();
                  }}
                  onCancel={() => setShowPollForm(false)}
                />
              ) : activePoll ? (
                <PollResults pollId={activePoll.id} isTeacher={true} />
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">No active poll. Create one to get started!</p>
                </div>
              )}
            </Card>

            <div className="flex justify-center">
              <Button
                size="lg"
                className="px-8"
                disabled={!canCreatePoll || showPollForm}
                onClick={() => setShowPollForm(true)}
              >
                <Plus className="w-5 h-5 mr-2" />
                Ask a new question
              </Button>
            </div>
          </>
        )}

        <ChatButton userType="teacher" userName="Teacher" />
      </div>
    </div>
  );
};

export default Teacher;
