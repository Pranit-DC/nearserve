"use client";

import * as Accordion from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";

type Question = {
  id: number;
  question: string;
  answer: string;
};

export default function FaqSection({
  topics,
}: {
  topics: { id: string; title: string; questions: Question[] }[];
}) {
  return (
    <Accordion.Root className="help-questions" type="single" collapsible>
      {topics.map(({ id: topicId, title, questions }) => (
        <div className="help-topic" id={topicId} key={topicId}>
          <h2>{title}</h2>
          {questions.map(({ id, question, answer }) => (
            <Accordion.Item key={id} value={id.toString()}>
              <Accordion.Header asChild>
                <h3>
                  <Accordion.Trigger>
                    <span>{question}</span>
                    <Plus aria-hidden="true" size={19} />
                  </Accordion.Trigger>
                </h3>
              </Accordion.Header>
              <Accordion.Content data-accordion-answer><p>{answer}</p></Accordion.Content>
            </Accordion.Item>
          ))}
        </div>
      ))}
    </Accordion.Root>
  );
}
