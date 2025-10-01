import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PollCreationFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

const PollCreationForm = ({ onSuccess, onCancel }: PollCreationFormProps) => {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [correctAnswer, setCorrectAnswer] = useState<string | null>(null);
  const [timeLimit, setTimeLimit] = useState(60);
  const { toast } = useToast();

  const addOption = () => {
    if (options.length < 6) {
      setOptions([...options, ""]);
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      const newOptions = options.filter((_, i) => i !== index);
      setOptions(newOptions);
      if (correctAnswer === options[index]) {
        setCorrectAnswer(null);
      }
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = async () => {
    if (!question.trim()) {
      toast({
        title: "Error",
        description: "Please enter a question",
        variant: "destructive",
      });
      return;
    }

    const filledOptions = options.filter(opt => opt.trim());
    if (filledOptions.length < 2) {
      toast({
        title: "Error",
        description: "Please provide at least 2 options",
        variant: "destructive",
      });
      return;
    }

    const { data, error } = await supabase
      .from('polls')
      .insert([
        {
          question,
          options: filledOptions,
          correct_answer: correctAnswer,
          time_limit: timeLimit,
          status: 'active'
        }
      ])
      .select()
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Failed to create poll",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: "Poll created successfully!",
    });
    onSuccess();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Enter your question</Label>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Rahul Bajaj"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="flex-1"
          />
          <div className="flex items-center gap-2 text-sm">
            <select
              value={timeLimit}
              onChange={(e) => setTimeLimit(Number(e.target.value))}
              className="border rounded px-2 py-1"
            >
              <option value={30}>30 seconds</option>
              <option value={60}>60 seconds</option>
              <option value={90}>90 seconds</option>
              <option value={120}>120 seconds</option>
            </select>
          </div>
        </div>
        <div className="text-xs text-right text-muted-foreground">
          {question.length}/100
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Label>Edit Options</Label>
          {options.map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium">
                {String.fromCharCode(65 + index)}
              </span>
              <Input
                placeholder="Rahul Bajaj"
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                className="flex-1"
              />
              {options.length > 2 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeOption(index)}
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          ))}
          {options.length < 6 && (
            <Button variant="outline" size="sm" onClick={addOption}>
              <Plus className="w-4 h-4 mr-2" />
              Add More option
            </Button>
          )}
        </div>

        <div className="space-y-4">
          <Label>Is it Correct?</Label>
          <RadioGroup value={correctAnswer || ""} onValueChange={setCorrectAnswer}>
            {options.map((option, index) => (
              option.trim() && (
                <div key={index} className="flex items-center space-x-2">
                  <RadioGroupItem value={option} id={`correct-${index}`} />
                  <Label htmlFor={`correct-${index}`} className="cursor-pointer">
                    Yes
                  </Label>
                  <RadioGroupItem value="" id={`incorrect-${index}`} />
                  <Label htmlFor={`incorrect-${index}`} className="cursor-pointer">
                    No
                  </Label>
                </div>
              )
            ))}
          </RadioGroup>
        </div>
      </div>

      <div className="flex justify-center gap-4">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSubmit}>
          Ask Question
        </Button>
      </div>
    </div>
  );
};

export default PollCreationForm;
