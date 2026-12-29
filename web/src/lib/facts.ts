// "Did you know?" facts shown while an answer loads.
// Curated like the rest of content.ts: every fact is worded from a passage in the knowledge base
// (CDC / AAP pages ingested in app/knowledge/source_registry.py), never written by the LLM and never
// "general knowledge". Keep them reassuring or curious, not alarming: a parent waiting on a worried
// question shouldn't read about warning signs here.

import type { TopicKey } from './content'

export interface Fact {
  text: string
  /** Child ages (in years, inclusive) the fact applies to */
  ages: [number, number]
  topic?: TopicKey
  pub: 'CDC' | 'AAP'
  /** Page the fact comes from, for anyone checking it against the source registry */
  sourceId: string
}

export const FACTS: Fact[] = [
  // Eating
  { text: 'Picky eating is often the norm for toddlers. With time, their appetite and eating usually level out.', ages: [2, 4], topic: 'eating', pub: 'AAP', sourceId: 'aap_picky_eating' },
  { text: 'Toddlers are especially open to trying foods arranged in fun, colourful shapes, and most love anything with a dip.', ages: [2, 4], topic: 'eating', pub: 'AAP', sourceId: 'aap_picky_eating' },
  { text: 'Toddlers don’t eat the same amount every day. Your job is to offer healthy food; how much to eat is your child’s job.', ages: [2, 3], topic: 'eating', pub: 'CDC', sourceId: 'cdc_milestones_2' },

  // Sleep
  { text: 'Two-year-olds need 11 to 14 hours of sleep a day, naps included.', ages: [2, 2], topic: 'sleep', pub: 'CDC', sourceId: 'cdc_toddlers_2_3' },
  { text: 'Children aged 3 to 5 need 10 to 13 hours of sleep a day, naps included.', ages: [3, 5], topic: 'sleep', pub: 'CDC', sourceId: 'cdc_preschoolers_3_5' },
  { text: 'Children who get enough sleep have a healthier immune system, and better behaviour, memory and mental health.', ages: [2, 6], topic: 'sleep', pub: 'AAP', sourceId: 'aap_sleep_hours' },
  { text: 'A simple routine like “brush, book, bed” helps young children wind down, and it works wherever you are.', ages: [2, 6], topic: 'sleep', pub: 'AAP', sourceId: 'aap_sleep_hours' },

  // Potty
  { text: 'Most children aren’t able to toilet train until 2 to 3 years old.', ages: [2, 3], topic: 'potty', pub: 'CDC', sourceId: 'cdc_milestones_2' },
  { text: 'Most children are bowel and bladder trained by age 4. Each one gets there in their own time.', ages: [2, 4], topic: 'potty', pub: 'AAP', sourceId: 'aap_potty_age' },
  { text: 'Letting your child flush the toilet themselves gives them a feeling of control.', ages: [2, 4], topic: 'potty', pub: 'AAP', sourceId: 'aap_potty_age' },

  // Language and listening
  { text: 'A two-year-old understands most of what you say, and often speaks fifty or more words.', ages: [2, 2], topic: 'listening', pub: 'AAP', sourceId: 'aap_language_2yo' },
  { text: 'Some children are simply more talkative than others. It doesn’t mean they’re smarter or know more words.', ages: [2, 3], topic: 'listening', pub: 'AAP', sourceId: 'aap_language_2yo' },
  { text: 'Just by listening and practising, children master many rules of grammar before they start school.', ages: [2, 4], topic: 'listening', pub: 'AAP', sourceId: 'aap_language_2yo' },
  { text: 'When your child says “more nana”, saying back “You want more banana” helps them learn how words sound.', ages: [2, 3], topic: 'listening', pub: 'CDC', sourceId: 'cdc_milestones_2' },
  { text: 'Answering “why” questions helps four-year-olds learn, and “I don’t know, let’s find out” is a fine answer.', ages: [4, 4], topic: 'listening', pub: 'CDC', sourceId: 'cdc_milestones_4' },

  // Behaviour
  { text: 'Two-year-olds spend most of their time testing limits: their own, yours and the world’s.', ages: [2, 3], topic: 'tantrum', pub: 'AAP', sourceId: 'aap_emotional_2yo' },
  { text: 'Toddlers are often angels with sitters. With you, they try harder things because they know you’ll rescue them.', ages: [2, 3], topic: 'tantrum', pub: 'AAP', sourceId: 'aap_emotional_2yo' },
  { text: 'Five-year-olds may start to “talk back” as a way to feel independent and see what happens.', ages: [5, 6], topic: 'tantrum', pub: 'CDC', sourceId: 'cdc_milestones_5' },

  // Feelings
  { text: 'The more confident and secure a two-year-old feels, the more independent and well behaved they tend to be.', ages: [2, 3], topic: 'feelings', pub: 'AAP', sourceId: 'aap_emotional_2yo' },
  { text: 'A preschooler’s vivid fantasy life helps them explore big emotions, from love to anger and fear.', ages: [3, 4], topic: 'feelings', pub: 'AAP', sourceId: 'aap_emotional_preschool' },
  { text: 'Occasional fears are common as children grow. With your support, they can learn to overcome them.', ages: [2, 6], topic: 'feelings', pub: 'AAP', sourceId: 'aap_fears' },

  // Friends and play
  { text: 'Around age 3, children start truly playing together instead of side by side, and begin to choose friends.', ages: [3, 4], pub: 'AAP', sourceId: 'aap_sharing' },
  { text: 'Three-year-olds can often work out disputes themselves by taking turns or trading toys.', ages: [3, 5], pub: 'AAP', sourceId: 'aap_sharing' },
  { text: 'Play helps children plan, get along with others and manage emotions. It even helps them cope with stress.', ages: [2, 6], pub: 'AAP', sourceId: 'aap_power_of_play' },
  { text: 'It’s your presence and attention that enrich young children, not fancy electronic gadgets.', ages: [2, 3], pub: 'AAP', sourceId: 'aap_power_of_play' },
  { text: 'Outdoor play lets children use all their senses, building balance and a sense of space.', ages: [2, 6], pub: 'AAP', sourceId: 'aap_power_of_play' },

  // Learning and development
  { text: 'Children younger than 6 often find it hard to tell reality from fantasy.', ages: [3, 6], pub: 'AAP', sourceId: 'aap_lying' },
  { text: 'For success at school, a child’s enthusiasm for learning matters more than how early they learn to read.', ages: [4, 6], pub: 'AAP', sourceId: 'aap_ready_to_read' },
  { text: 'Three-year-olds are starting to learn about numbers and counting.', ages: [3, 3], pub: 'CDC', sourceId: 'cdc_milestones_3' },
  { text: 'Milestones are things most children, 75% or more, can do by a certain age.', ages: [2, 5], pub: 'CDC', sourceId: 'cdc_milestones_3' },
]

/** Facts for this child, the ones about the question's topic first, the rest shuffled */
export function factsFor(age: number | undefined, topic: TopicKey | null): Fact[] {
  const fits = FACTS.filter((f) => age === undefined || (age >= f.ages[0] && age <= f.ages[1]))
  const shuffled = [...fits].sort(() => Math.random() - 0.5)
  return [...shuffled.filter((f) => topic && f.topic === topic), ...shuffled.filter((f) => !topic || f.topic !== topic)]
}
