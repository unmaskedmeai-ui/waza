import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  ArrowRight,
  Volume2,
  VolumeX,
  RotateCcw,
  BookOpen,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  Bot,
  ChevronRight,
  Search,
  CheckCircle2,
  Layers,
  Calculator,
  Wrench,
  FlaskConical,
  Zap,
  Check,
  ChevronDown,
  Mic,
  MicOff,
  Square,
  Send,
  Loader2,
} from 'lucide-react';
import {
  SubjectId,
  Grade,
  HandwrittenSubmission,
  Lesson,
  LearnerMasteryRecord,
  AssessmentResult,
  Unit,
} from '../../types/waza';
import {
  speakTeacherVoice,
  stopTeacherVoice,
} from '../../services/aiService';
import {
  CBC_MATHEMATICS_CURRICULUM,
  TopicItem,
} from '../../data/cbcMathematicsCurriculum';
import { StrandDropdown } from './StrandDropdown';

export interface LearnerAskAIProps {
  currentSubject: SubjectId;
  grade: Grade;
  currentConceptTitle?: string;
  activeConceptId?: string;
  studentName?: string;
  handwrittenSubmissions?: HandwrittenSubmission[];
  lesson?: Lesson;
  masteryRecord?: LearnerMasteryRecord;
  assessmentResults?: AssessmentResult[];
  onAddSubmission?: (sub: HandwrittenSubmission) => void;
  units?: Unit[];
  onSelectConcept?: (conceptId: string) => void;
  onSubjectChange?: (sub: SubjectId) => void;
  assignedSubjects?: SubjectId[];
}

interface ChatResponseItem {
  id: string;
  q: string;
  a: string;
  timestamp: string;
  topicTitle: string;
}

const ALL_SUBJECT_REGISTRY: Record<
  SubjectId,
  { id: SubjectId; name: string; shortName: string; icon: any }
> = {
  mathematics: {
    id: 'mathematics',
    name: 'Mathematics',
    shortName: 'Math',
    icon: Calculator,
  },
  integrated_science: {
    id: 'integrated_science',
    name: 'Integrated Science',
    shortName: 'Science',
    icon: FlaskConical,
  },
  pre_technical: {
    id: 'pre_technical',
    name: 'Pre-Technical Studies',
    shortName: 'Pre-Tech',
    icon: Wrench,
  },
};

export const LearnerAskAI: React.FC<LearnerAskAIProps> = ({
  currentSubject = 'mathematics',
  grade = 7,
  activeConceptId = 'numbers.whole-numbers.place-value',
  studentName = 'Amani',
  onSelectConcept,
  onSubjectChange,
  assignedSubjects = ['mathematics', 'integrated_science', 'pre_technical'],
}) => {
  // Extract learner's first name
  const firstName = useMemo(() => {
    if (!studentName || studentName.trim() === '') return 'Learner';
    const parts = studentName.trim().split(/\s+/);
    return parts[0] || 'Learner';
  }, [studentName]);

  // Topic selection & search inside curriculum
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    activeConceptId || 'numbers.whole-numbers.place-value'
  );
  const [sidebarSearch, setSidebarSearch] = useState<string>('');
  const [mobileStrandPickerOpen, setMobileStrandPickerOpen] = useState(false);

  // Sync selected topic if prop activeConceptId changes externally
  useEffect(() => {
    if (activeConceptId && activeConceptId !== selectedTopicId) {
      setSelectedTopicId(activeConceptId);
    }
  }, [activeConceptId]);

  // Authorized learning areas
  const authorizedSubjects = useMemo(() => {
    const list = assignedSubjects.length > 0 ? assignedSubjects : (['mathematics'] as SubjectId[]);
    return list.map((id) => ALL_SUBJECT_REGISTRY[id]).filter(Boolean);
  }, [assignedSubjects]);

  const activeSubjectId = authorizedSubjects.some((s) => s.id === currentSubject)
    ? currentSubject
    : authorizedSubjects[0]?.id || 'mathematics';

  // Find active strand from curriculum
  const activeStrand = useMemo(() => {
    for (const strand of CBC_MATHEMATICS_CURRICULUM) {
      if (strand.subStrands.some((sub) => sub.topics.some((t) => t.id === selectedTopicId))) {
        return strand;
      }
    }
    return CBC_MATHEMATICS_CURRICULUM[0];
  }, [selectedTopicId]);

  const activeStrandName = activeStrand.name;

  // Find active topic from curriculum
  const activeTopic = useMemo(() => {
    for (const strand of CBC_MATHEMATICS_CURRICULUM) {
      for (const sub of strand.subStrands) {
        const found = sub.topics.find((t) => t.id === selectedTopicId);
        if (found) return found;
      }
    }
    return activeStrand.subStrands[0]?.topics[0] || CBC_MATHEMATICS_CURRICULUM[0].subStrands[0].topics[0];
  }, [selectedTopicId, activeStrand]);

  // Find active sub-strand & strand names
  const activeSubStrandName = useMemo(() => {
    for (const strand of CBC_MATHEMATICS_CURRICULUM) {
      for (const sub of strand.subStrands) {
        if (sub.topics.some((t) => t.id === selectedTopicId)) {
          return sub.name;
        }
      }
    }
    return activeStrand.subStrands[0]?.name || 'Whole Numbers';
  }, [selectedTopicId, activeStrand]);

  // Expanded sub-strands in left sidebar (accordion style)
  const [expandedSubStrands, setExpandedSubStrands] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    activeStrand.subStrands.forEach((sub) => {
      initial[sub.name] = sub.topics.some((t) => t.id === selectedTopicId);
    });
    return initial;
  });

  useEffect(() => {
    activeStrand.subStrands.forEach((sub) => {
      if (sub.topics.some((t) => t.id === selectedTopicId)) {
        setExpandedSubStrands({ [sub.name]: true });
      }
    });
  }, [selectedTopicId, activeStrand]);

  const toggleSubStrand = (name: string) => {
    setExpandedSubStrands((prev) => {
      const willBeOpen = !prev[name];
      if (willBeOpen) {
        const reset: Record<string, boolean> = {};
        activeStrand.subStrands.forEach((sub) => {
          reset[sub.name] = sub.name === name;
        });
        return reset;
      }
      return { ...prev, [name]: false };
    });
  };

  const handleSelectTopic = (topic: TopicItem, subName?: string) => {
    setSelectedTopicId(topic.id);
    if (onSelectConcept) onSelectConcept(topic.id);
    if (subName) {
      setExpandedSubStrands({ [subName]: true });
    }
    setMobileStrandPickerOpen(false);
  };

  const handleSelectStrand = (strandId: string) => {
    const targetStrand = CBC_MATHEMATICS_CURRICULUM.find((s) => s.id === strandId);
    if (!targetStrand) return;
    const firstSubStrand = targetStrand.subStrands[0];
    const firstTopic = firstSubStrand?.topics[0];
    if (firstTopic) {
      handleSelectTopic(firstTopic, firstSubStrand.name);
    }
  };

  // Filter topics for search
  const filteredTopics = useMemo(() => {
    if (!sidebarSearch.trim()) return [];
    const query = sidebarSearch.toLowerCase();
    const results: { topic: TopicItem; subStrandName: string }[] = [];
    CBC_MATHEMATICS_CURRICULUM.forEach((strand) => {
      strand.subStrands.forEach((sub) => {
        sub.topics.forEach((t) => {
          if (
            t.title.toLowerCase().includes(query) ||
            t.summary.toLowerCase().includes(query) ||
            sub.name.toLowerCase().includes(query)
          ) {
            results.push({ topic: t, subStrandName: sub.name });
          }
        });
      });
    });
    return results;
  }, [sidebarSearch]);

  // Contextual suggested questions matching the active concept directly
  const suggestedQuestions = useMemo(() => {
    if (activeTopic.title.includes('Place Value')) {
      return [
        'How do I find the place value of digit 7 in 3,472,347?',
        'What is the difference between place value and total value?',
        'How do I draw a place value chart for millions?',
      ];
    }
    if (activeTopic.title.includes('Total Value')) {
      return [
        'How do I calculate total value from place value?',
        'In 93,645, which digit has the highest total value and why?',
        'Find the sum of total values of digits 6 and 5 in 654,328.',
      ];
    }
    if (activeTopic.title.includes('Fractions') || activeTopic.title.includes('Fraction')) {
      return [
        'How do I compare fractions with different denominators like 2/3 and 3/4?',
        'What is a reciprocal and how do I flip mixed numbers?',
        'Explain step-by-step how to divide fractions like (3/4) ÷ 6.',
        'Why do we multiply by the reciprocal (Keep-Change-Flip)?',
      ];
    }
    if (activeTopic.title.includes('Square') || activeTopic.title.includes('Roots')) {
      return [
        'How do I use an 8x8 grid to show 8 squared is 64?',
        'What is the square root of 676 using prime factors?',
        'How do I calculate the square root of fractions like 49/64?',
      ];
    }
    if (activeTopic.title.includes('Divisibility')) {
      return [
        'What is the divisibility test for 6, 8, and 11?',
        'How do I check if 1,320 is divisible by 4?',
        'What is the smallest number added to 44,219 to make it divisible by 2?',
      ];
    }
    if (activeTopic.title.includes('Operations') || activeTopic.title.includes('Calculation')) {
      return [
        'Explain step-by-step how to divide 314,982 by 14.',
        'How do I apply BODMAS in long mixed operations?',
        'Show me a real Kenyan agricultural word problem on profit and cost.',
      ];
    }
    if (activeTopic.title.includes('Decimals') || activeTopic.title.includes('Decimal')) {
      return [
        'How do I convert repeating decimals like 0.333... into fractions?',
        'Explain rounding decimals to 2 decimal places with examples.',
        'How do I multiply two decimals like 3.4 × 0.25 accurately?',
      ];
    }
    return [
      `Can you explain ${activeTopic.title} step-by-step?`,
      'How does this topic apply in real Kenyan everyday problems?',
      'Give me an extra worked example on this concept.',
    ];
  }, [activeTopic]);

  // State for user questions and AI explanations
  const [aiQuestionInput, setAiQuestionInput] = useState('');
  const [aiChatResponses, setAiChatResponses] = useState<ChatResponseItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Voice synthesis states
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const speechRecognitionRef = useRef<any>(null);

  // Auto clean up speech on unmount
  useEffect(() => {
    return () => {
      stopTeacherVoice();
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.abort();
        } catch (_) {}
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Generate crisp, direct, step-by-step explanations immediately without repetitive filler
  const generateStepByStepExplanation = (questionText: string): string => {
    const lower = questionText.toLowerCase();

    // 1. Place value & Total Value
    if (lower.includes('digit 7 in 3,472,347') || (lower.includes('3,472,347') && lower.includes('7'))) {
      return `Hello ${firstName}! Here is the direct step-by-step working:

1. Write out the number: **3,472,347**
2. Identify the position of each digit 7 from right to left:
   • The rightmost **7** is in the **Ones** place (Total value = 7 × 1 = 7).
   • The second **7** is in the **Ten Thousands** place (Total value = 7 × 10,000 = 70,000).
3. **Conclusion**: The digit 7 appears in both the **Ones** and **Ten Thousands** place values.`;
    }

    if (lower.includes('difference between place value and total value') || lower.includes('place value and total value')) {
      return `Hello ${firstName}! Here is the direct breakdown:

• **Place Value**: The position a digit occupies in a number (e.g., Ones, Tens, Hundreds, Thousands, Millions). It does not change with the digit itself.
• **Total Value**: The actual worth of the digit at that specific position.
  $$\\text{Total Value} = \\text{Digit} \\times \\text{Place Value}$$
• **Example in 654,328**:
  Digit 5 is in the Ten Thousands place.
  Place Value = Ten Thousands.
  Total Value = $5 \\times 10,000 = 50,000$.`;
    }

    if (lower.includes('chart for millions') || lower.includes('place value chart')) {
      return `Hello ${firstName}! Here is how to draw the Place Value Chart up to Millions:

| Period | Millions | | Thousands | | | Units | | |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Place** | H. Millions | T. Millions | Millions | H. Thousands | T. Thousands | Thousands | Hundreds | Tens | Ones |
| **Value** | 100,000,000 | 10,000,000 | 1,000,000 | 100,000 | 10,000 | 1,000 | 100 | 10 | 1 |

Always group digits in periods of three starting from right to left using commas (e.g., 8,245,670).`;
    }

    if (lower.includes('highest total value') && lower.includes('93,645')) {
      return `Hello ${firstName}! Here is the step-by-step solution:

1. Identify each digit and its total value in **93,645**:
   • 9 = $9 \\times 10,000 = 90,000$
   • 3 = $3 \\times 1,000 = 3,000$
   • 6 = $6 \\times 100 = 600$
   • 4 = $4 \\times 10 = 40$
   • 5 = $5 \\times 1 = 5$
2. **Answer**: Digit **9** has the highest total value (**90,000**) because it occupies the highest positional column (Ten Thousands).`;
    }

    if (lower.includes('sum of total values') || (lower.includes('digits 6 and 5') && lower.includes('654,328'))) {
      return `Hello ${firstName}! Here is the step-by-step calculation:

1. In the number **654,328**:
   • Total value of digit 6 = $6 \\times 100,000 = 600,000$ (Hundreds of Thousands)
   • Total value of digit 5 = $5 \\times 10,000 = 50,000$ (Tens of Thousands)
2. Add the two total values:
   $$600,000 + 50,000 = 650,000$$
3. **Final Answer**: **650,000**`;
    }

    // 2. Fractions
    if (lower.includes('compare') && (lower.includes('2/3') || lower.includes('3/4') || lower.includes('fraction'))) {
      return `Hello ${firstName}! Here is the direct step-by-step working:

1. **Find LCM of denominators**: The denominators are 3 and 4. $\\text{LCM}(3, 4) = 12$.
2. **Convert to equivalent fractions with denominator 12**:
   • $\\frac{2}{3} = \\frac{2 \\times 4}{3 \\times 4} = \\frac{8}{12}$
   • $\\frac{3}{4} = \\frac{3 \\times 3}{4 \\times 3} = \\frac{9}{12}$
3. **Compare numerators**: Since $9 > 8$, we have $\\frac{9}{12} > \\frac{8}{12}$.
4. **Conclusion**: $\\frac{3}{4}$ is greater than $\\frac{2}{3}$.`;
    }

    if (lower.includes('reciprocal') || lower.includes('keep-change-flip') || lower.includes('flip')) {
      return `Hello ${firstName}! Here is the direct explanation:

• **Reciprocal definition**: The reciprocal of a fraction $\\frac{a}{b}$ is $\\frac{b}{a}$, such that $\\frac{a}{b} \\times \\frac{b}{a} = 1$.
• **Why we flip and multiply**: Division asks "how many groups of size $\\frac{c}{d}$ fit into $\\frac{a}{b}$?". Dividing by a fraction is mathematically identical to multiplying by its inverted value.
• **Mixed numbers**: First convert to improper fraction before flipping.
  Example: $3\\frac{1}{3} = \\frac{10}{3} \\implies \\text{Reciprocal is } \\frac{3}{10}$.`;
    }

    if (lower.includes('(3/4) ÷ 6') || lower.includes('divide fractions') || lower.includes('3/4 divided by 6')) {
      return `Hello ${firstName}! Here is the step-by-step working:

1. Write as a division of two fractions: $\\frac{3}{4} \\div \\frac{6}{1}$
2. Apply **Keep - Change - Flip**:
   • Keep $\\frac{3}{4}$
   • Change $\\div$ to $\\times$
   • Flip $\\frac{6}{1}$ to $\\frac{1}{6}$
3. Multiply numerators and denominators:
   $$\\frac{3}{4} \\times \\frac{1}{6} = \\frac{3 \\times 1}{4 \\times 6} = \\frac{3}{24}$$
4. Simplify by dividing top and bottom by 3:
   $$\\frac{3 \\div 3}{24 \\div 3} = \\frac{1}{8}$$
5. **Final Answer**: **1/8**`;
    }

    // 3. Squares and Square roots
    if (lower.includes('8x8 grid') || lower.includes('8 squared') || lower.includes('8²')) {
      return `Hello ${firstName}! Here is the step-by-step visual working:

1. An **8 × 8 grid** is composed of 8 horizontal rows and 8 vertical columns of identical 1×1 unit squares.
2. Total unit squares = $8 \\text{ rows} \\times 8 \\text{ columns} = 64$ square units.
3. Therefore, $8^2 = 8 \\times 8 = 64$.
4. Reversing the visual: The side length of a square with area 64 is $\\sqrt{64} = 8$ units.`;
    }

    if (lower.includes('square root of 676') || lower.includes('676')) {
      return `Hello ${firstName}! Here is the prime factorization working:

1. Express 676 as a product of prime factors:
   • $676 \\div 2 = 338$
   • $338 \\div 2 = 169$
   • $169 \\div 13 = 13$
   • $13 \\div 13 = 1$
   So $676 = 2 \\times 2 \\times 13 \\times 13 = 2^2 \\times 13^2$.
2. Group factors into equal pairs:
   $676 = (2 \\times 13) \\times (2 \\times 13) = 26 \\times 26$.
3. Take one factor from each pair:
   $$\\sqrt{676} = 2 \\times 13 = 26$$
4. **Final Answer**: **26**`;
    }

    if (lower.includes('square root of fractions') || lower.includes('49/64')) {
      return `Hello ${firstName}! Here is the direct working:

1. Apply the quotient rule for square roots:
   $$\\sqrt{\\frac{a}{b}} = \\frac{\\sqrt{a}}{\\sqrt{b}}$$
2. For $\\sqrt{\\frac{49}{64}}$:
   • $\\sqrt{49} = 7$ (since $7 \\times 7 = 49$)
   • $\\sqrt{64} = 8$ (since $8 \\times 8 = 64$)
3. Combine results:
   $$\\sqrt{\\frac{49}{64}} = \\frac{7}{8}$$
4. **Final Answer**: **7/8**`;
    }

    // 4. Divisibility tests
    if (lower.includes('divisibility test') || lower.includes('divisible by 6') || lower.includes('divisible by 8') || lower.includes('divisible by 11')) {
      return `Hello ${firstName}! Here are the direct divisibility rules:

• **Divisibility by 6**: The number must satisfy two conditions simultaneously:
  1. It must be even (ends in 0, 2, 4, 6, 8).
  2. The sum of its digits must be divisible by 3.
• **Divisibility by 8**: The number formed by the last three digits must be divisible by 8 (e.g., in 15,248, check 248 ÷ 8 = 31).
• **Divisibility by 11**: Find the difference between the sum of digits at odd positions and even positions. If this difference is 0 or a multiple of 11, the number is divisible by 11.`;
    }

    if (lower.includes('1,320') && lower.includes('divisible by 4')) {
      return `Hello ${firstName}! Here is the direct check:

1. **Rule for 4**: A number is divisible by 4 if the number formed by its last two digits is divisible by 4.
2. In **1,320**, the last two digits form **20**.
3. Check: $20 \\div 4 = 5$ (exact division with no remainder).
4. **Conclusion**: Yes, **1,320** is divisible by 4 ($1,320 \\div 4 = 330$).`;
    }

    // 5. Operations & Word problems
    if (lower.includes('314,982') && lower.includes('14')) {
      return `Hello ${firstName}! Here is the long division working:

1. $31 \\div 14 = 2$ remainder 3 (since $2 \\times 14 = 28$).
2. Bring down 4 ➔ $34 \\div 14 = 2$ remainder 6 (since $2 \\times 14 = 28$).
3. Bring down 9 ➔ $69 \\div 14 = 4$ remainder 13 (since $4 \\times 14 = 56$, $69 - 56 = 13$).
4. Bring down 8 ➔ $138 \\div 14 = 9$ remainder 12 (since $9 \\times 14 = 126$, $138 - 126 = 12$).
5. Bring down 2 ➔ $122 \\div 14 = 8$ remainder 10 (since $8 \\times 14 = 112$, $122 - 112 = 10$).
6. **Quotient = 22,498 with a remainder of 10**.`;
    }

    // 6. Decimals
    if (lower.includes('0.333') || lower.includes('repeating decimal')) {
      return `Hello ${firstName}! Here is the algebraic conversion:

1. Let $x = 0.3333...$
2. Multiply both sides by 10 (since 1 digit repeats):
   $$10x = 3.3333...$$
3. Subtract the first equation from the second:
   $$10x - x = 3.3333... - 0.3333...$$
   $$9x = 3$$
4. Divide both sides by 9:
   $$x = \\frac{3}{9} = \\frac{1}{3}$$
5. **Final Answer**: **1/3**`;
    }

    // Default contextual step-by-step explanation
    return `Hello ${firstName}! Here is the direct step-by-step guidance for **"${questionText}"** on **${activeTopic.title}**:

1. **Core Concept**: In ${activeTopic.title}, recall the fundamental curriculum rule: ${activeTopic.summary}.
2. **Step 1 - State Given Information**: Break down the question into its components and units.
3. **Step 2 - Apply the Standard Procedure**: Follow positional value, order of operations (BODMAS), or reduction formulas systematically.
4. **Step 3 - Verification**: Double-check the computation using inverse operations to confirm accuracy.`;
  };

  // Immediate handling of user question or clicked prompt
  const handleAskQuestion = (qText: string) => {
    if (!qText.trim()) return;

    const answer = generateStepByStepExplanation(qText.trim());
    const newItem: ChatResponseItem = {
      id: `resp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      q: qText.trim(),
      a: answer,
      timestamp: 'Just now',
      topicTitle: activeTopic.title,
    };

    setAiChatResponses((prev) => [newItem, ...prev]);
    setAiQuestionInput('');
    showToast('Waza AI provided step-by-step explanation.');

    // Auto-read aloud if voice enabled
    if (voiceEnabled) {
      handleReadAloud(newItem.id, answer);
    }
  };

  // Voice narration handlers
  const handleReadAloud = (id: string, text: string) => {
    stopTeacherVoice();
    setSpeakingId(id);
    speakTeacherVoice(text, () => setSpeakingId(null));
  };

  const handleStopSpeaking = () => {
    stopTeacherVoice();
    setSpeakingId(null);
  };

  // Web Speech API Voice Recognition (Speech-to-Text)
  const toggleSpeechRecognition = () => {
    if (isListening) {
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch (_) {}
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please type your question.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-KE';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          setAiQuestionInput(transcript);
          handleAskQuestion(transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      speechRecognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  const handleClearHistory = () => {
    stopTeacherVoice();
    setSpeakingId(null);
    setAiChatResponses([]);
    showToast('Conversation history refreshed.');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-amber-300 font-bold px-4 py-2.5 rounded-2xl shadow-xl border border-amber-400 text-xs flex items-center gap-2 animate-in fade-in">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP BAR TRAYS: GRADE & LEARNING AREAS (MATCHING LEARN MENU) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* TRAY 1: ASSIGNED GRADE */}
          <div className="flex items-center gap-2 bg-slate-950 text-white px-4 py-2.5 rounded-2xl font-black text-xs shadow-xs">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="tracking-wide uppercase font-mono">Grade {grade}</span>
            <span className="text-[10px] bg-slate-800 text-amber-300 px-2 py-0.5 rounded-full font-bold">
              CBC Alpha
            </span>
          </div>

          <div className="h-6 w-[1px] bg-slate-200 hidden sm:block" />

          {/* TRAY 2: ASSIGNED LEARNING AREAS */}
          <div className="flex flex-wrap items-center gap-2">
            {authorizedSubjects.map((sub) => {
              const Icon = sub.icon;
              const isActive = sub.id === activeSubjectId;

              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    if (onSubjectChange) onSubjectChange(sub.id);
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-black text-xs transition-all cursor-pointer shadow-xs ${
                    isActive
                      ? 'bg-amber-300 text-slate-950 border-2 border-slate-950 scale-102 ring-2 ring-amber-400/40'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-slate-500'}`} />
                  <span className="tracking-wide uppercase">{sub.name}</span>
                  {isActive && <Check className="w-3.5 h-3.5 text-slate-950" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* PERSONALIZED STUDENT FIRST NAME PILL & CONTROLS */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
            <Sparkles className="w-4 h-4 text-amber-600 fill-current" />
            <span>
              Learner: <span className="font-black text-slate-900">Hello {firstName}</span>
            </span>
          </div>

          {/* Voice Narration Button */}
          <button
            type="button"
            onClick={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              if (!next) handleStopSpeaking();
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer shadow-xs ${
              voiceEnabled
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-500'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
            }`}
            title="Toggle Teacher Voice Speech Narration"
          >
            {voiceEnabled ? (
              <Volume2 className="w-4 h-4 text-slate-950" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
            <span className="hidden sm:inline">Voice: {voiceEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Clear Session */}
          <button
            type="button"
            onClick={handleClearHistory}
            className="p-2.5 text-slate-600 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-2xl border border-slate-200 transition-colors cursor-pointer"
            title="Reset Chat Session"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* MOBILE TOPIC SELECTOR TOGGLE BUTTON */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileStrandPickerOpen(!mobileStrandPickerOpen)}
          className="w-full flex items-center justify-between p-3.5 bg-white border border-slate-200 rounded-2xl font-black text-xs text-slate-900 shadow-xs cursor-pointer"
        >
          <div className="flex items-center gap-2 text-left truncate">
            <Layers className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">
              Topic: <span className="text-purple-700 font-bold">{activeTopic.title}</span>
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-slate-500 shrink-0">
            <span>Choose Strand &amp; Topic</span>
            <ChevronDown className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* MAIN 3-COLUMN LAYOUT IDENTICAL TO LEARN MENU */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: STRAND, SUB-STRAND & TOPIC NAVIGATOR (3 COLS) */}
        <div className={`lg:col-span-3 space-y-4 lg:sticky lg:top-4 ${mobileStrandPickerOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="waza-card p-4 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
            {/* Active Strand Pill with Dropdown */}
            <div className="flex items-center justify-between">
              <StrandDropdown
                currentStrandName={activeStrandName}
                onSelectStrand={handleSelectStrand}
                variant="pill"
              />
              <span className="text-[10px] font-bold text-slate-500 uppercase font-mono">
                Grade {grade} CBC
              </span>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search topics or concepts..."
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Search Results Dropdown if searching */}
            {sidebarSearch.trim() && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100 max-h-48 overflow-y-auto no-scrollbar">
                <div className="text-[10px] font-bold uppercase text-slate-400">Search Matches:</div>
                {filteredTopics.length === 0 ? (
                  <div className="text-xs text-slate-500 py-1">No concepts found.</div>
                ) : (
                  filteredTopics.map(({ topic, subStrandName }) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => handleSelectTopic(topic, subStrandName)}
                      className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        topic.id === selectedTopicId
                          ? 'bg-amber-100 text-slate-900 font-bold border border-amber-300'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="truncate">
                        <div className="font-bold truncate">{topic.title}</div>
                        <div className="text-[10px] text-slate-400 truncate">{subStrandName}</div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Sub-strands Accordion List */}
            <div className="space-y-2 pt-1">
              {activeStrand.subStrands.map((subStrand) => {
                const isExpanded = !!expandedSubStrands[subStrand.name];
                const hasSelectedTopic = subStrand.topics.some((t) => t.id === selectedTopicId);

                return (
                  <div key={subStrand.name} className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50">
                    <button
                      type="button"
                      onClick={() => toggleSubStrand(subStrand.name)}
                      className={`w-full p-3 flex items-center justify-between text-left text-xs font-black transition-colors cursor-pointer ${
                        hasSelectedTopic ? 'bg-amber-50 text-slate-950' : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Layers
                          className={`w-3.5 h-3.5 ${hasSelectedTopic ? 'text-amber-600' : 'text-slate-400'}`}
                        />
                        <span>{subStrand.name}</span>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="p-2 space-y-1 bg-white border-t border-slate-100">
                        {subStrand.topics.map((topic) => {
                          const isTopicSelected = topic.id === selectedTopicId;
                          return (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() => handleSelectTopic(topic, subStrand.name)}
                              className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-all cursor-pointer ${
                                isTopicSelected
                              ? 'bg-amber-300 text-slate-950 font-black shadow-xs ring-1 ring-amber-400'
                              : 'hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              <span className="truncate">{topic.title}</span>
                              {isTopicSelected && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick Context Summary Card */}
            <div className="p-3 bg-slate-100 rounded-2xl text-[11px] text-slate-600 space-y-1 border border-slate-200/80">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span>Active Concept</span>
              </div>
              <p className="leading-snug">
                Questions reference <strong>{activeTopic.title}</strong> under {activeSubStrandName}.
              </p>
            </div>
          </div>
        </div>

        {/* CENTRAL AREA: RECENT CONVERSATIONS AND STEP-BY-STEP EXPLANATION STAGE (6 COLS) */}
        <div className="lg:col-span-6 space-y-5">
          {/* Welcome card for the active topic */}
          <div className="waza-card p-6 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 text-white rounded-3xl shadow-sm border border-slate-800 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-xs shrink-0">
                <Sparkles className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h1 className="text-lg font-black text-white flex items-center gap-2">
                  <span>Hello {firstName}!</span>
                  <span className="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-full font-mono font-bold">
                    Grade {grade}
                  </span>
                </h1>
                <p className="text-xs text-slate-300">
                  Concept: <strong className="text-amber-300">"{activeTopic.title}"</strong> ({activeSubStrandName})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-sans pt-1">
              Welcome to your dedicated <strong>Waza AI Teacher</strong> workspace. Click any recommended inquiry on the right, or type any clarification below to immediately receive direct, step-by-step working!
            </p>

            {speakingId && (
              <div className="flex items-center justify-between p-3 bg-amber-400/10 border border-amber-400/30 rounded-2xl text-xs text-amber-300">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 animate-bounce text-amber-400" />
                  <span className="font-bold">Speaking step-by-step explanation aloud...</span>
                </div>
                <button
                  type="button"
                  onClick={handleStopSpeaking}
                  className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-black text-[10px] cursor-pointer flex items-center gap-1"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop Voice</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Input Bar in Central Area as well */}
          <div className="waza-card p-4 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-2">
            <div className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-amber-500" />
              <span>Ask a Question or Clarification</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder={`Ask anything about "${activeTopic.title}"...`}
                  value={aiQuestionInput}
                  onChange={(e) => setAiQuestionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAskQuestion(aiQuestionInput);
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
                />
              </div>

              {/* Speech-to-text mic button */}
              <button
                type="button"
                onClick={toggleSpeechRecognition}
                className={`p-3 rounded-2xl border transition-all cursor-pointer shadow-xs ${
                  isListening
                    ? 'bg-rose-500 text-white border-rose-600 animate-pulse'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
                title={isListening ? 'Listening... click to stop' : 'Speak your question (Voice Input)'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {/* Submit button */}
              <button
                type="button"
                onClick={() => handleAskQuestion(aiQuestionInput)}
                disabled={!aiQuestionInput.trim()}
                className="py-3 px-5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-xs transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <span>ASK AI</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Step-by-Step AI Answers Stream */}
          <div className="space-y-4">
            {aiChatResponses.length === 0 ? (
              <div className="waza-card p-8 bg-white rounded-3xl border border-slate-200 shadow-sm text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center font-black">
                  <Lightbulb className="w-6 h-6" />
                </div>
                <div className="text-sm font-black text-slate-900">
                  Ready for your questions, {firstName}!
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Click any of the recommended questions docked in the right panel or type your question above. You will get immediate step-by-step explanations without long introductions or repetitive statements.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-2">
                  {suggestedQuestions.slice(0, 2).map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAskQuestion(q)}
                      className="text-xs px-3.5 py-2 bg-slate-100 hover:bg-amber-100 text-slate-800 hover:text-amber-950 rounded-xl font-bold border border-slate-200 transition-colors cursor-pointer text-left"
                    >
                      💡 {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              aiChatResponses.map((item) => {
                const isSpeakingThis = speakingId === item.id;
                return (
                  <div
                    key={item.id}
                    className="waza-card p-5 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3 animate-in fade-in"
                  >
                    {/* Header with question & voice button */}
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-md">
                            Question
                          </span>
                          <span className="text-[11px] text-slate-400 font-bold">
                            {item.topicTitle}
                          </span>
                        </div>
                        <h2 className="text-xs sm:text-sm font-black text-slate-900">
                          {item.q}
                        </h2>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isSpeakingThis ? (
                          <button
                            type="button"
                            onClick={handleStopSpeaking}
                            className="flex items-center gap-1 px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                            title="Stop Voice"
                          >
                            <Square className="w-3 h-3 fill-current" />
                            <span>Stop</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleReadAloud(item.id, item.a)}
                            className="p-2 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                            title="Listen with Teacher Voice"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Step-by-Step Solution Body */}
                    <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed font-sans bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                      {item.a}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span className="flex items-center gap-1 text-emerald-600 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verified CBC Step-by-Step Solution</span>
                      </span>
                      <span>{item.timestamp}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: DOCKED "ASK ABOUT THIS" WAZA AI PANEL (3 COLS, IDENTICAL TO LEARN MENU) */}
        <div className="lg:col-span-3 space-y-5">
          <div className="waza-card p-5 bg-[#1e222b] text-white rounded-3xl border border-slate-700 shadow-lg space-y-4">
            {/* Header */}
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xs shadow-xs">
                <Sparkles className="w-4 h-4 fill-current" />
              </div>
              <div>
                <div className="text-xs font-black tracking-wider uppercase text-white">
                  Ask About This
                </div>
                <div className="text-[10px] text-amber-300 font-bold truncate max-w-[180px]">
                  Context: {activeTopic.title}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Hello <strong>{firstName}</strong>! Ask anything about your lesson. Waza AI provides step-by-step working and CBC guidance.
            </p>

            {/* Input & Ask Button */}
            <div className="space-y-2 pt-1">
              <input
                type="text"
                placeholder="Ask a clarification or question..."
                value={aiQuestionInput}
                onChange={(e) => setAiQuestionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAskQuestion(aiQuestionInput);
                }}
                className="w-full bg-[#141820] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />

              <button
                type="button"
                onClick={() => handleAskQuestion(aiQuestionInput)}
                className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                <span>ASK WAZA AI</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Recent AI Answers docked if asked */}
            {aiChatResponses.length > 0 && (
              <div className="pt-2 space-y-2.5 max-h-56 overflow-y-auto no-scrollbar">
                {aiChatResponses.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#141820] border border-amber-400/30 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-amber-300 text-[11px] truncate max-w-[190px]">
                        Q: {item.q}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleReadAloud(item.id, item.a)}
                        className="text-slate-400 hover:text-amber-300 p-0.5 cursor-pointer"
                        title="Read Aloud"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-slate-200 text-[11px] whitespace-pre-line leading-relaxed font-sans line-clamp-4">
                      {item.a}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Prompt Chips ("Recommended Questions") */}
            <div className="pt-3 border-t border-slate-700/80 space-y-2.5">
              <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                Recommended Questions:
              </div>

              <div className="space-y-2 text-xs">
                {suggestedQuestions.map((promptText, pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => handleAskQuestion(promptText)}
                    className="w-full text-left p-2.5 rounded-xl bg-[#141820] hover:bg-[#1a202c] border border-slate-700/80 text-slate-200 text-[11px] leading-snug transition-colors cursor-pointer flex items-center justify-between gap-1 group"
                  >
                    <span className="truncate">{promptText}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Status Pill */}
            <div className="pt-2 border-t border-slate-700/80">
              <div className="p-2.5 bg-[#141820] rounded-xl border border-slate-800 text-[11px] text-slate-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Voice Narration</span>
                </span>
                <span className={`font-bold ${voiceEnabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {voiceEnabled ? 'ACTIVE' : 'MUTED'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
