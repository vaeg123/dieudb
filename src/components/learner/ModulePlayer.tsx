"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Loader2, ExternalLink } from "lucide-react";
import type { Module, ContentNode, Quiz, QuizQuestion, UserProgress } from "@/generated/prisma/client";

type ModuleWithData = Module & {
  nodes: ContentNode[];
  quiz: (Quiz & { questions: QuizQuestion[] }) | null;
};

interface Props {
  module: ModuleWithData;
  userId: string;
  spaceSlug: string;
  progress: UserProgress | null;
}

export function ModulePlayer({ module, spaceSlug, progress }: Props) {
  const router = useRouter();
  const [completing, setCompleting] = useState(false);
  const isCompleted = progress?.status === "COMPLETED" || progress?.status === "MASTERED";

  async function completeModule() {
    setCompleting(true);
    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moduleId: module.id, action: "COMPLETE" }),
    });
    setCompleting(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Content Nodes */}
      {module.nodes.map((node) => (
        <NodeRenderer key={node.id} node={node} />
      ))}

      {/* Quiz */}
      {module.quiz && module.type === "QUIZ" && (
        <QuizComponent
          quiz={module.quiz}
          moduleId={module.id}
          spaceSlug={spaceSlug}
          isCompleted={isCompleted}
        />
      )}

      {/* Production module */}
      {module.type === "PRODUCTION" && (
        <SubmissionForm moduleId={module.id} isCompleted={isCompleted} />
      )}

      {/* Complete button (for non-quiz, non-production modules) */}
      {module.type !== "QUIZ" && module.type !== "PRODUCTION" && !isCompleted && (
        <div className="pt-4">
          <Button
            onClick={completeModule}
            disabled={completing}
            className="bg-violet-600 hover:bg-violet-500"
          >
            {completing ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <CheckCircle className="h-4 w-4 mr-2" />
            )}
            Marquer comme complété
          </Button>
        </div>
      )}

      {isCompleted && module.type !== "QUIZ" && module.type !== "PRODUCTION" && (
        <div className="flex items-center gap-2 text-green-400 pt-2">
          <CheckCircle className="h-4 w-4" />
          <span className="text-sm">Module complété</span>
        </div>
      )}
    </div>
  );
}

function NodeRenderer({ node }: { node: ContentNode }) {
  const content = node.content as Record<string, unknown>;

  switch (node.type) {
    case "TEXT":
      return (
        <div className="prose prose-invert max-w-none">
          {node.title && <h3 className="text-xl font-bold mb-3">{node.title}</h3>}
          <div
            className="text-white/80 leading-relaxed whitespace-pre-wrap"
            dangerouslySetInnerHTML={{ __html: (content.html as string) ?? (content.text as string) ?? "" }}
          />
        </div>
      );

    case "VIDEO":
      return (
        <div className="rounded-xl overflow-hidden bg-black aspect-video">
          {node.title && <p className="text-sm text-white/60 mb-2">{node.title}</p>}
          {content.muxPlaybackId ? (
            <iframe
              src={`https://stream.mux.com/${content.muxPlaybackId}`}
              className="w-full h-full"
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : content.url ? (
            <video controls className="w-full h-full" src={content.url as string} />
          ) : null}
        </div>
      );

    case "EMBED":
      return (
        <div className="rounded-xl overflow-hidden aspect-video">
          <iframe
            src={content.url as string}
            className="w-full h-full"
            allowFullScreen
          />
        </div>
      );

    case "PDF":
    case "DOWNLOAD":
      return (
        <a
          href={content.url as string}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 p-4 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
        >
          <div className="h-10 w-10 rounded-lg bg-violet-950 flex items-center justify-center text-violet-400 font-bold text-xs">
            {node.type}
          </div>
          <div className="flex-1">
            <p className="font-medium">{node.title ?? "Document"}</p>
            <p className="text-xs text-white/40">{content.filename as string}</p>
          </div>
          <ExternalLink className="h-4 w-4 text-white/40" />
        </a>
      );

    case "IMAGE":
      return (
        <div className="rounded-xl overflow-hidden">
          {node.title && <p className="text-sm text-white/60 mb-2">{node.title}</p>}
          <img src={content.url as string} alt={node.title ?? ""} className="w-full rounded-xl" />
        </div>
      );

    default:
      return null;
  }
}

function QuizComponent({
  quiz,
  moduleId,
  spaceSlug,
  isCompleted,
}: {
  quiz: Quiz & { questions: QuizQuestion[] };
  moduleId: string;
  spaceSlug: string;
  isCompleted: boolean;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<{ score: number; passed: boolean; feedback: Array<{ questionId: string; correct: boolean }> } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submitQuiz() {
    setSubmitting(true);
    const res = await fetch(`/api/quiz/${moduleId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answers: Object.entries(answers).map(([questionId, selectedOptions]) => ({
          questionId,
          selectedOptions,
        })),
      }),
    });
    const data = await res.json();
    setResult(data);
    setSubmitting(false);
    if (data.passed) {
      setTimeout(() => router.refresh(), 1500);
    }
  }

  if (isCompleted) {
    return (
      <div className="p-4 rounded-xl bg-green-950 border border-green-800 flex items-center gap-2">
        <CheckCircle className="h-5 w-5 text-green-400" />
        <p className="text-green-300 font-medium">Quiz réussi</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold">Quiz de validation</h3>
        <Badge className="bg-yellow-950 text-yellow-300 border-yellow-800">
          Score minimum : {quiz.passingScore}%
        </Badge>
      </div>

      {result ? (
        <div className={`p-6 rounded-xl border ${result.passed ? "bg-green-950 border-green-800" : "bg-red-950 border-red-800"}`}>
          <p className="text-2xl font-black mb-1">
            {result.score.toFixed(0)}%
          </p>
          <p className={`font-bold ${result.passed ? "text-green-300" : "text-red-300"}`}>
            {result.passed ? "Quiz réussi ! Prochain module débloqué." : "Score insuffisant. Réessayez."}
          </p>
          {!result.passed && (
            <Button
              onClick={() => setResult(null)}
              variant="outline"
              className="mt-4 border-white/20 text-white hover:bg-white/10"
            >
              Réessayer
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {quiz.questions.map((question, qi) => {
              const options = question.options as Array<{ id: string; text: string }>;
              return (
                <div key={question.id} className="p-5 rounded-xl border border-white/10 bg-white/[0.02]">
                  <p className="font-medium mb-4">
                    {qi + 1}. {question.text}
                  </p>
                  <div className="space-y-2">
                    {options.map((option) => {
                      const isSelected = answers[question.id]?.includes(option.id);
                      return (
                        <button
                          key={option.id}
                          onClick={() => {
                            setAnswers((prev) => ({
                              ...prev,
                              [question.id]:
                                question.type === "MULTIPLE_CHOICE"
                                  ? isSelected
                                    ? (prev[question.id] ?? []).filter((id) => id !== option.id)
                                    : [...(prev[question.id] ?? []), option.id]
                                  : [option.id],
                            }));
                          }}
                          className={`w-full text-left px-4 py-3 rounded-lg border transition-all text-sm ${
                            isSelected
                              ? "border-violet-500 bg-violet-950/50 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/30"
                          }`}
                        >
                          {option.text}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <Button
            onClick={submitQuiz}
            disabled={submitting || Object.keys(answers).length < quiz.questions.length}
            className="bg-violet-600 hover:bg-violet-500"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Soumettre mes réponses
          </Button>
        </>
      )}
    </div>
  );
}

function SubmissionForm({
  moduleId,
  isCompleted,
}: {
  moduleId: string;
  isCompleted: boolean;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (isCompleted) {
    return (
      <div className="p-4 rounded-xl bg-green-950 border border-green-800 flex items-center gap-2">
        <CheckCircle className="h-5 w-5 text-green-400" />
        <p className="text-green-300 font-medium">Livrable soumis et approuvé</p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="p-4 rounded-xl bg-blue-950 border border-blue-800">
        <p className="text-blue-300 font-medium">Livrable soumis</p>
        <p className="text-sm text-blue-400/70 mt-1">Le créateur reviewera votre travail sous peu.</p>
      </div>
    );
  }

  async function submitWork() {
    setSubmitting(true);
    await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moduleId, content, linkUrl: linkUrl || undefined }),
    });
    setSubmitting(false);
    setSubmitted(true);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold">Soumettre votre livrable</h3>
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Décrivez votre travail, copiez votre réponse, ou expliquez votre démarche..."
        className="min-h-32 bg-white/5 border-white/20 text-white placeholder:text-white/30"
      />
      <input
        type="url"
        value={linkUrl}
        onChange={(e) => setLinkUrl(e.target.value)}
        placeholder="Lien vers votre travail (optionnel — Notion, Google Doc, Figma...)"
        className="w-full px-4 py-2.5 rounded-lg border border-white/20 bg-white/5 text-white placeholder:text-white/30 text-sm focus:outline-none focus:border-violet-500"
      />
      <Button
        onClick={submitWork}
        disabled={submitting || (!content && !linkUrl)}
        className="bg-violet-600 hover:bg-violet-500"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
        Soumettre mon livrable
      </Button>
    </div>
  );
}
