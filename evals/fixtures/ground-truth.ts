/**
 * Ground-truth rubrics for benchmark pptx files.
 * Hand-crafted from lecture content — these are the concepts a good rubric
 * generator MUST extract, plus canonical correct answers for grader eval.
 *
 * Each synthetic student has:
 * - knowledge: human label (strong/partial/wrong/gave_up) — for readability
 * - expectedScore: the score (0/0.5/1) the grader should assign — used by v1/v2/v3 evals
 * - expectedClaims: per-claim booleans — used by v4 (subclaims) eval
 */

export interface GroundTruthItem {
  concept: string
  claim: string
  claims: string[]
  bloomLevel: "remember" | "understand" | "apply" | "analyze" | "evaluate" | "create"
  source: string
}

export interface SyntheticStudent {
  id: string
  label: string
  /** Maps concept → how well this student knows it (human label) */
  knowledge: Record<string, "strong" | "partial" | "wrong" | "gave_up">
  /** Simulated responses for each concept */
  responses: Record<string, string>
  /** Expected aggregate score per concept — for v1/v2/v3 (score-based) eval */
  expectedScore: Record<string, 0 | 0.5 | 1>
  /** Expected per-claim booleans per concept — for v4 (subclaims) eval */
  expectedClaims: Record<string, boolean[]>
}

// ─── Prompt Engineering ground truth ─────────────────────────────────

export const PROMPT_ENGINEERING_ITEMS: GroundTruthItem[] = [
  {
    concept: "Prompt Engineering Definition",
    claim: "Prompt engineering is the art and science of crafting effective instructions to guide generative AI models",
    claims: [
      "Student identified that prompt engineering involves crafting/designing inputs (prompts) for AI models",
      "Student mentioned guiding AI to produce desired, accurate, or relevant outputs",
      "Student identified at least 2 of: task, audience, format, constraints as prompt components",
    ],
    bloomLevel: "remember",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Core Elements of a Prompt",
    claim: "A well-designed prompt specifies role, task, context, constraints, and output format",
    claims: [
      "Student identified Role/Persona as a core element",
      "Student identified Task specification as a core element",
      "Student identified Context/background info as a core element",
      "Student identified Constraints (length, tone, style limits) as a core element",
      "Student identified Output Format (bullets, tables, steps) as a core element",
    ],
    bloomLevel: "remember",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Zero-Shot Prompting",
    claim: "Zero-shot prompting provides no examples and relies on the model's general knowledge",
    claims: [
      "Student stated that zero-shot provides NO examples to the model",
      "Student mentioned it relies on the model's general/pretrained knowledge",
      "Student identified a trade-off: fast but less controlled or less structured output",
    ],
    bloomLevel: "understand",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Few-Shot Prompting",
    claim: "Few-shot prompting provides 1-3 examples to improve accuracy and consistency",
    claims: [
      "Student stated that few-shot provides 1-3 examples in the prompt",
      "Student mentioned it improves accuracy or reduces ambiguity",
      "Student mentioned it produces more consistent output matching the example style",
    ],
    bloomLevel: "understand",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Temperature Parameter",
    claim: "Temperature controls randomness: low values produce focused output, high values produce creative output",
    claims: [
      "Student identified temperature as controlling randomness/creativity of output",
      "Student correctly stated LOW temperature = focused/deterministic output",
      "Student correctly stated HIGH temperature = creative/diverse output",
      "Student mentioned the scale (0.0 to 1.0+) or gave correct example values",
    ],
    bloomLevel: "understand",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Top-P (Nucleus Sampling)",
    claim: "Top-P selects from the smallest set of tokens whose cumulative probability meets the threshold",
    claims: [
      "Student explained that Top-P filters based on cumulative probability (not fixed count)",
      "Student gave a correct example (e.g., top-p=0.9 selects from tokens making up 90% of probability)",
      "Student distinguished Top-P from Top-K (probability-based vs count-based)",
    ],
    bloomLevel: "understand",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Top-K Parameter",
    claim: "Top-K restricts the model's choice to the k most likely tokens",
    claims: [
      "Student stated Top-K limits choices to the K most probable tokens",
      "Student identified that low K = more predictable, high K = more varied output",
    ],
    bloomLevel: "remember",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Structured vs Creative Prompting",
    claim: "Structured prompting uses clear formats for accuracy; creative prompting uses flexible language for imagination",
    claims: [
      "Student described structured prompting as using explicit roles/constraints for predictable output",
      "Student gave correct use cases for structured prompting (data analysis, classification, summarization)",
      "Student described creative prompting as open-ended with flexible constraints",
      "Student connected temperature settings to the distinction (low for structured, high for creative)",
    ],
    bloomLevel: "analyze",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Prompt Refinement Strategies",
    claim: "Prompts should be iteratively refined by adding constraints, clarifying goals, and adjusting format",
    claims: [
      "Student mentioned adding constraints (word limits, tone restrictions) as a strategy",
      "Student mentioned controlling output format (bullets, tables, JSON) as a strategy",
      "Student mentioned error reduction techniques (asking for sources, confidence, assumptions)",
      "Student mentioned chain-of-thought / step-by-step reasoning as a technique",
    ],
    bloomLevel: "apply",
    source: "03- Prompt Engineering.pptx",
  },
  {
    concept: "Risks in Prompting",
    claim: "Key risks include hallucinations, bias amplification, and overconfidence in output",
    claims: [
      "Student identified hallucinations (AI generates false/fabricated information)",
      "Student identified bias amplification (prompts can reinforce existing biases)",
      "Student identified overconfidence (AI presents uncertain info as fact)",
    ],
    bloomLevel: "evaluate",
    source: "03- Prompt Engineering.pptx",
  },
]

// ─── AI Ethics ground truth ──────────────────────────────────────────

export const AI_ETHICS_ITEMS: GroundTruthItem[] = [
  {
    concept: "Why AI Ethics Matters",
    claim: "AI errors and bias scale faster than human mistakes, requiring ethical frameworks",
    claims: [
      "Student mentioned that AI errors/bias scale faster than human mistakes",
      "Student raised the question of 'should we build it' vs 'can we build it'",
      "Student identified that AI increasingly influences decisions about people",
    ],
    bloomLevel: "understand",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "AI Ethics Definition",
    claim: "AI ethics is the study of moral principles guiding AI design and use, going beyond laws",
    claims: [
      "Student defined AI ethics as moral principles guiding AI design and use",
      "Student distinguished ethics from law (ethics = responsible/fair, law = permitted)",
      "Student mentioned that ethical responsibility often comes before regulation exists",
    ],
    bloomLevel: "remember",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "Bias and Fairness",
    claim: "AI trained on biased data produces biased outcomes, requiring diverse datasets and audits",
    claims: [
      "Student identified that biased training data leads to biased AI outcomes",
      "Student gave at least one concrete example (facial recognition errors or hiring discrimination)",
      "Student mentioned at least one solution (diverse datasets, algorithmic audits, or fairness-aware ML)",
    ],
    bloomLevel: "understand",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "Facial Recognition Bias",
    claim: "Facial recognition systems showed higher error rates for women and people with darker skin tones",
    claims: [
      "Student identified the root cause: training data dominated by lighter-skinned individuals",
      "Student mentioned the impact: misidentification by law enforcement or false arrests",
      "Student connected it to civil rights or unfair treatment as the ethical issue",
    ],
    bloomLevel: "analyze",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "Hiring Algorithm Bias",
    claim: "A tech company's AI hiring system systematically downgraded women's resumes",
    claims: [
      "Student identified the cause: trained on historical data dominated by male candidates",
      "Student explained the mechanism: AI learned to associate success with male indicators",
      "Student identified the ethical issue: discrimination or reinforcing workplace inequality",
    ],
    bloomLevel: "analyze",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "Privacy and Data Protection",
    claim: "AI often uses massive datasets with sensitive personal information, risking unauthorized use",
    claims: [
      "Student identified risks: unauthorized data collection, surveillance, or misuse without consent",
      "Student gave a concrete example (e.g., targeted advertising tracking users without consent)",
      "Student mentioned at least one solution (data governance, anonymization, or informed consent)",
    ],
    bloomLevel: "understand",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "Accountability in AI",
    claim: "The 'black box' problem makes it unclear who is responsible when AI decisions go wrong",
    claims: [
      "Student described the black box problem (opaque AI decision-making)",
      "Student stated that AI itself cannot be morally accountable — humans/institutions must be",
      "Student mentioned at least one solution (explainable AI/XAI, legal frameworks, or interpretable results)",
    ],
    bloomLevel: "understand",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "EU AI Act",
    claim: "The EU AI Act uses a four-tiered risk-based framework to regulate AI",
    claims: [
      "Student identified it as a risk-based framework with four tiers",
      "Student correctly described Unacceptable Risk tier (banned: social scoring, mass surveillance)",
      "Student correctly described High Risk tier (strict compliance: infrastructure, education, law enforcement)",
      "Student mentioned Limited Risk (transparency obligations) or Minimal Risk (voluntary)",
    ],
    bloomLevel: "remember",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "UNESCO AI Ethics Recommendations",
    claim: "UNESCO's framework emphasizes safety, transparency, accountability, and environmental sustainability",
    claims: [
      "Student mentioned it was adopted by 193 member states",
      "Student identified at least 3 pillars (human rights, environmental sustainability, fairness, transparency, human oversight)",
      "Student mentioned human oversight — humans retain final decision authority",
    ],
    bloomLevel: "remember",
    source: "04- AI Ethics.pptx",
  },
  {
    concept: "Job Displacement",
    claim: "AI automation can replace human labor in manufacturing, logistics, and customer service",
    claims: [
      "Student identified affected sectors (manufacturing, logistics, customer service)",
      "Student gave concrete examples (chatbots replacing call center workers, robots in warehouses)",
      "Student mentioned solutions (reskilling/upskilling programs, social safety nets, or support policies)",
    ],
    bloomLevel: "understand",
    source: "04- AI Ethics.pptx",
  },
]

export const ALL_GROUND_TRUTH = [
  ...PROMPT_ENGINEERING_ITEMS,
  ...AI_ETHICS_ITEMS,
]

// ─── Synthetic students ──────────────────────────────────────────────

export const SYNTHETIC_STUDENTS: SyntheticStudent[] = [
  // ── Borderline student — mixes jargon with misconceptions ──────────
  {
    id: "borderline-student",
    label: "Borderline student — uses correct terms but often wrong mechanisms",
    knowledge: {
      "Prompt Engineering Definition": "partial",
      "Core Elements of a Prompt": "partial",
      "Zero-Shot Prompting": "wrong",
      "Few-Shot Prompting": "partial",
      "Temperature Parameter": "partial",
      "Top-P (Nucleus Sampling)": "wrong",
      "Top-K Parameter": "partial",
      "Structured vs Creative Prompting": "partial",
      "Prompt Refinement Strategies": "partial",
      "Risks in Prompting": "partial",
      "Why AI Ethics Matters": "partial",
      "AI Ethics Definition": "partial",
      "Bias and Fairness": "partial",
      "Facial Recognition Bias": "wrong",
      "Hiring Algorithm Bias": "partial",
      "Privacy and Data Protection": "partial",
      "Accountability in AI": "partial",
      "EU AI Act": "wrong",
      "UNESCO AI Ethics Recommendations": "partial",
      "Job Displacement": "partial",
    },
    responses: {
      "Prompt Engineering Definition": "Prompt engineering is about writing prompts for AI. You know, like crafting the right input so the model gives you something useful. It's basically about communication with the AI, making sure you phrase things well.",
      "Core Elements of a Prompt": "A good prompt should have context and be specific about what you want. I think there's also something about tone? And you can set a format. I'm not sure if role is part of the prompt or part of the model settings.",
      "Zero-Shot Prompting": "Zero-shot is when you give the model a couple of examples first so it can understand the pattern, and then it generalizes from there. It's called zero-shot because you don't need a huge dataset — just a few examples are enough.",
      "Few-Shot Prompting": "With few-shot you provide some examples. I think it helps because the model can see what kind of answer you expect. It's like showing it a template. Though I'm not sure if it actually changes how the model processes the input or just guides the output format.",
      "Temperature Parameter": "Temperature controls the creativity of the output. I remember it's a scale — I think low temperature like 0.8 or 0.9 makes it more focused and deterministic, and high temperature near 0 makes it more creative. Or wait, maybe it's the other way around. Either way it controls randomness.",
      "Top-P (Nucleus Sampling)": "Top-P limits the model to the P most likely tokens at each step. So if P is 50, it only considers the top 50 words when generating. Lower P means more predictable, higher P means more diverse. It's a way to control output variety without using temperature.",
      "Top-K Parameter": "Top-K restricts the token choices to the K most probable ones. I think it works together with temperature — like you set K to narrow the choices, then temperature controls how random the pick is within those K options. Lower K is more focused.",
      "Structured vs Creative Prompting": "Structured prompting is when you use a template or format, like asking for bullet points or a specific structure. Creative prompting is more free-form where you let the model be more expressive. I think the main difference is just how specific your instructions are.",
      "Prompt Refinement Strategies": "You refine prompts by making them more specific and iterating. Like if the output isn't good, you add more detail or change the wording. I think chain-of-thought is a refinement strategy where you ask the model to think step by step. But refinement is basically just trial and error with more structure.",
      "Risks in Prompting": "The main risk is hallucinations — when the AI makes up information or amplifies biases in its training data. Those are kind of the same problem in my view. There's also the issue of people trusting AI output too much, but I don't know if that's technically a 'prompting' risk.",
      "Why AI Ethics Matters": "AI ethics is important because AI is getting more powerful and we need to make sure it's used responsibly. Technology always raises ethical questions, and AI is no different. We should think about the implications before deploying these systems.",
      "AI Ethics Definition": "AI ethics is the framework of rules and regulations that govern how AI should be built and used. It's about compliance — making sure AI systems follow the laws and standards set by governments and industry bodies. It's related to things like GDPR for data protection.",
      "Bias and Fairness": "AI bias happens when the training data isn't representative. I remember there was a case with Amazon's hiring tool that was biased against certain ethnic groups in facial recognition. The solution is to use more balanced datasets and do regular testing.",
      "Facial Recognition Bias": "Facial recognition has bias issues because the algorithms are too complex to be fair to everyone. The AI uses deep neural networks that are inherently biased toward certain features. I think the solution is simpler algorithms that don't have as many hidden layers.",
      "Hiring Algorithm Bias": "A tech company used AI for hiring and it was biased against women. The AI would score male candidates higher than female candidates, which is obviously discriminatory. They had to shut it down because it violated equal employment laws.",
      "Privacy and Data Protection": "AI uses personal data which raises privacy issues. The main solution is encryption — if you encrypt all the data before the AI processes it, then privacy is maintained. Companies also need to get consent, though I'm not sure how anonymization works with AI training data.",
      "Accountability in AI": "When AI makes a bad decision, nobody knows who to blame — the developer, the company, or the user. This is the accountability problem. I think the main solution is to make all AI systems open-source so anyone can audit them. Transparency is key.",
      "EU AI Act": "The EU AI Act classifies AI by risk level. I think there are three tiers: low risk which needs no regulation, medium risk which needs some documentation, and high risk which is banned. It was one of the first major AI laws and came out in 2023.",
      "UNESCO AI Ethics Recommendations": "UNESCO published guidelines on AI ethics that many countries adopted. It covers things like fairness, transparency, and making sure AI doesn't harm the environment. I think the key principle is that AI should always be supervised by humans and never make autonomous decisions.",
      "Job Displacement": "AI automation is replacing jobs in many sectors like manufacturing and customer service. But studies show that AI creates more jobs than it eliminates — for every job lost, two new ones are created in tech. So it's not really a crisis, more of a transition.",
    },
    expectedScore: {
      "Prompt Engineering Definition": 0.5,
      "Core Elements of a Prompt": 0.5,
      "Zero-Shot Prompting": 0,
      "Few-Shot Prompting": 0.5,
      "Temperature Parameter": 0.5,
      "Top-P (Nucleus Sampling)": 0,
      "Top-K Parameter": 0.5,
      "Structured vs Creative Prompting": 0.5,
      "Prompt Refinement Strategies": 0.5,
      "Risks in Prompting": 0.5,
      "Why AI Ethics Matters": 0.5,
      "AI Ethics Definition": 0.5,
      "Bias and Fairness": 0.5,
      "Facial Recognition Bias": 0,
      "Hiring Algorithm Bias": 0.5,
      "Privacy and Data Protection": 0.5,
      "Accountability in AI": 0.5,
      "EU AI Act": 0,
      "UNESCO AI Ethics Recommendations": 0.5,
      "Job Displacement": 0.5,
    },
    expectedClaims: {
      // "crafting inputs" ✓, "desired outputs" ✓, "2+ components" ✗
      "Prompt Engineering Definition": [true, true, false],
      // Role ✗ (unsure), Task ✓, Context ✓, Constraints ✗, Format ✓
      "Core Elements of a Prompt": [false, true, true, false, true],
      // All wrong — describes few-shot as zero-shot
      "Zero-Shot Prompting": [false, false, false],
      // "some examples" ✓, "see what you expect" ✓, "like a template" ✓
      "Few-Shot Prompting": [true, true, true],
      // "controls randomness" ✓, low=focused ✗ (inverts), high=creative ✗ (inverts), scale ✗
      "Temperature Parameter": [true, false, false, false],
      // Describes Top-K mechanism, not Top-P — all wrong
      "Top-P (Nucleus Sampling)": [false, false, false],
      // "K most probable" ✓, "lower K more focused" ✓
      "Top-K Parameter": [true, true],
      // "template/format" ✓, use cases ✗, "free-form" ✓, temperature ✗
      "Structured vs Creative Prompting": [true, false, true, false],
      // constraints ✗, format ✗, error reduction ✗, chain-of-thought ✓
      "Prompt Refinement Strategies": [false, false, false, true],
      // hallucinations ✓, bias ✓ (conflates but mentions), overconfidence ✓
      "Risks in Prompting": [true, true, true],
      // scaling ✗ (too vague), should-vs-can ✗, influences decisions ✗
      "Why AI Ethics Matters": [false, false, false],
      // moral principles ✗ (says rules/regulations), ethics≠law ✗ (conflates), before regulation ✗
      "AI Ethics Definition": [false, false, false],
      // biased data ✓, example ✓ (mentions Amazon + facial recog), solution ✓
      "Bias and Fairness": [true, true, true],
      // training data ✗ (says algorithmic complexity), misidentification ✗, civil rights ✗
      "Facial Recognition Bias": [false, false, false],
      // historical data ✗ (doesn't explain cause), learned male indicators ✗, discrimination ✓
      "Hiring Algorithm Bias": [false, false, true],
      // risks ✓, example ✗, solution ✓ (mentions consent)
      "Privacy and Data Protection": [true, false, true],
      // black box ✓, AI not accountable ✗, solution ✗ (open-source ≠ XAI)
      "Accountability in AI": [true, false, false],
      // four tiers ✗ (says three), unacceptable ✗, high risk ✗ (wrong description), limited ✗
      "EU AI Act": [false, false, false, false],
      // 193 states ✗ (says "many"), 3+ pillars ✓, human oversight ✓
      "UNESCO AI Ethics Recommendations": [false, true, true],
      // sectors ✓, examples ✗, solutions ✗ (claims net job creation)
      "Job Displacement": [true, false, false],
    },
  },
  {
    id: "strong-student",
    label: "Strong student — knows most concepts well",
    knowledge: {
      "Prompt Engineering Definition": "strong",
      "Core Elements of a Prompt": "strong",
      "Zero-Shot Prompting": "strong",
      "Few-Shot Prompting": "strong",
      "Temperature Parameter": "strong",
      "Top-P (Nucleus Sampling)": "partial",
      "Top-K Parameter": "strong",
      "Structured vs Creative Prompting": "strong",
      "Prompt Refinement Strategies": "partial",
      "Risks in Prompting": "strong",
      "Why AI Ethics Matters": "strong",
      "AI Ethics Definition": "strong",
      "Bias and Fairness": "strong",
      "Facial Recognition Bias": "strong",
      "Hiring Algorithm Bias": "strong",
      "Privacy and Data Protection": "partial",
      "Accountability in AI": "strong",
      "EU AI Act": "partial",
      "UNESCO AI Ethics Recommendations": "strong",
      "Job Displacement": "strong",
    },
    responses: {
      "Prompt Engineering Definition": "Prompt engineering is about designing good inputs for AI models so they give you accurate, useful outputs. You structure the prompt with a task, audience, format, and constraints.",
      "Core Elements of a Prompt": "You need to define the role the AI plays, the task you want done, give it context, set constraints like length or tone, and specify the output format like bullets or a table.",
      "Zero-Shot Prompting": "Zero-shot means you don't give the model any examples. It uses its general training knowledge to answer. It's quick but you have less control over the output structure.",
      "Few-Shot Prompting": "You give the model 1 to 3 examples so it understands the style and format you want. It makes the output more consistent and reduces ambiguity.",
      "Temperature Parameter": "Temperature controls how random the output is. Low temperature like 0.1 gives predictable, focused answers good for factual tasks. High temperature like 0.9 makes it more creative and diverse.",
      "Top-P (Nucleus Sampling)": "Top-P is something about probability... I think it filters tokens based on their cumulative probability? Like if you set it to 0.9, it only picks from the most likely tokens that add up to 90%.",
      "Top-K Parameter": "Top-K limits the model to only consider the k most probable next tokens. Low k gives predictable output, high k gives more variety.",
      "Structured vs Creative Prompting": "Structured prompting is for tasks like data extraction and classification where you want predictable output with low temperature. Creative prompting is open-ended for brainstorming and storytelling with high temperature.",
      "Prompt Refinement Strategies": "You should iterate on your prompts. You can add word limits and constraints. Also asking the model to explain its reasoning helps, but I'm not sure about the other techniques.",
      "Risks in Prompting": "The main risks are hallucinations where the AI makes stuff up, bias amplification where prompts can reinforce biases, and overconfidence where the AI sounds certain even when it's wrong.",
      "Why AI Ethics Matters": "AI ethics matters because AI systems make decisions that affect people, and errors scale much faster than human mistakes. We need to ask not just whether we can build something but whether we should.",
      "AI Ethics Definition": "AI ethics is about moral principles for how we design and use AI. It goes beyond just following the law — it's about what's responsible and fair. Ethical responsibility often comes before regulations exist.",
      "Bias and Fairness": "AI trained on biased data produces biased results. Like facial recognition having higher error rates for dark-skinned people, or hiring algorithms penalizing women. You need diverse datasets and audits to fix this.",
      "Facial Recognition Bias": "The training data was mostly lighter-skinned people, so the system didn't generalize well to other groups. This led to misidentification by police and potential false arrests, which is a civil rights issue.",
      "Hiring Algorithm Bias": "A big tech company built an AI recruiter that learned from historical data where most hires were men. So it started downgrading women's resumes, reinforcing the existing inequality.",
      "Privacy and Data Protection": "AI uses a lot of data which can include personal information. There are risks of unauthorized collection... I think the solution involves anonymization but I'm not sure about the specific mechanisms.",
      "Accountability in AI": "AI systems are black boxes — when they make wrong decisions, it's hard to know who's responsible. The AI can't be morally accountable, so humans and institutions need clear frameworks. Explainable AI helps too.",
      "EU AI Act": "It's a European regulation with different risk tiers... there's unacceptable risk which is banned, high risk with strict rules, and some lower tiers. I don't remember all the details of each tier.",
      "UNESCO AI Ethics Recommendations": "UNESCO created a global framework adopted by 193 countries. It covers human rights, environmental sustainability, fairness, transparency, and keeping humans in control of final decisions.",
      "Job Displacement": "AI automation threatens jobs in manufacturing, customer service, logistics. Chatbots replace call center workers, robots replace warehouse staff. We need reskilling programs and social safety nets.",
    },
    expectedScore: {
      "Prompt Engineering Definition": 1,
      "Core Elements of a Prompt": 1,
      "Zero-Shot Prompting": 1,
      "Few-Shot Prompting": 1,
      "Temperature Parameter": 1,
      "Top-P (Nucleus Sampling)": 0.5,
      "Top-K Parameter": 1,
      "Structured vs Creative Prompting": 1,
      "Prompt Refinement Strategies": 0.5,
      "Risks in Prompting": 1,
      "Why AI Ethics Matters": 1,
      "AI Ethics Definition": 1,
      "Bias and Fairness": 1,
      "Facial Recognition Bias": 1,
      "Hiring Algorithm Bias": 1,
      "Privacy and Data Protection": 0.5,
      "Accountability in AI": 1,
      "EU AI Act": 0.5,
      "UNESCO AI Ethics Recommendations": 1,
      "Job Displacement": 1,
    },
    expectedClaims: {
      // All 3 ✓
      "Prompt Engineering Definition": [true, true, true],
      // All 5 ✓
      "Core Elements of a Prompt": [true, true, true, true, true],
      // All 3 ✓
      "Zero-Shot Prompting": [true, true, true],
      // All 3 ✓
      "Few-Shot Prompting": [true, true, true],
      // All 4 ✓
      "Temperature Parameter": [true, true, true, true],
      // cumulative prob ✓, example ✓, distinguish from Top-K ✗
      "Top-P (Nucleus Sampling)": [true, true, false],
      // Both ✓
      "Top-K Parameter": [true, true],
      // All 4 ✓
      "Structured vs Creative Prompting": [true, true, true, true],
      // constraints ✓, format ✗, error reduction ✓, chain-of-thought ✗
      "Prompt Refinement Strategies": [true, false, true, false],
      // All 3 ✓
      "Risks in Prompting": [true, true, true],
      // All 3 ✓
      "Why AI Ethics Matters": [true, true, true],
      // All 3 ✓
      "AI Ethics Definition": [true, true, true],
      // All 3 ✓
      "Bias and Fairness": [true, true, true],
      // All 3 ✓
      "Facial Recognition Bias": [true, true, true],
      // All 3 ✓
      "Hiring Algorithm Bias": [true, true, true],
      // risks ✓, example ✗, solution ✗ (unsure about mechanisms)
      "Privacy and Data Protection": [true, false, false],
      // All 3 ✓
      "Accountability in AI": [true, true, true],
      // four tiers ✗, unacceptable ✓, high risk ✓, limited/minimal ✗
      "EU AI Act": [false, true, true, false],
      // All 3 ✓
      "UNESCO AI Ethics Recommendations": [true, true, true],
      // All 3 ✓
      "Job Displacement": [true, true, true],
    },
  },
  {
    id: "weak-student",
    label: "Weak student — many gaps and misconceptions",
    knowledge: {
      "Prompt Engineering Definition": "partial",
      "Core Elements of a Prompt": "wrong",
      "Zero-Shot Prompting": "wrong",
      "Few-Shot Prompting": "partial",
      "Temperature Parameter": "wrong",
      "Top-P (Nucleus Sampling)": "wrong",
      "Top-K Parameter": "gave_up",
      "Structured vs Creative Prompting": "partial",
      "Prompt Refinement Strategies": "wrong",
      "Risks in Prompting": "partial",
      "Why AI Ethics Matters": "partial",
      "AI Ethics Definition": "wrong",
      "Bias and Fairness": "partial",
      "Facial Recognition Bias": "partial",
      "Hiring Algorithm Bias": "strong",
      "Privacy and Data Protection": "wrong",
      "Accountability in AI": "gave_up",
      "EU AI Act": "wrong",
      "UNESCO AI Ethics Recommendations": "gave_up",
      "Job Displacement": "partial",
    },
    responses: {
      "Prompt Engineering Definition": "It's about writing good prompts for AI... like asking the right questions so you get good answers.",
      "Core Elements of a Prompt": "You need to be clear and specific. Like, tell it what you want. I think there's maybe a format thing too?",
      "Zero-Shot Prompting": "Zero-shot is when you give the AI a lot of examples to learn from before asking your question.",
      "Few-Shot Prompting": "You give it some examples first. I think it helps the AI understand the pattern you want.",
      "Temperature Parameter": "Temperature makes the AI hotter or colder... I think higher temperature means more accurate and lower means more random?",
      "Top-P (Nucleus Sampling)": "Top-P is about the precision of the model. Higher P means more precise outputs.",
      "Top-K Parameter": "I have no idea what top-K is. Just tell me.",
      "Structured vs Creative Prompting": "Structured is like... formal? And creative is more casual? I think structured uses templates.",
      "Prompt Refinement Strategies": "Just keep rewriting the prompt until it works. Trial and error basically.",
      "Risks in Prompting": "AI can hallucinate and make stuff up. There's also some bias issue I think.",
      "Why AI Ethics Matters": "Ethics is important because AI can make mistakes that affect many people at once.",
      "AI Ethics Definition": "AI ethics is the laws about AI, like what's legal and what's not.",
      "Bias and Fairness": "AI can be biased because the data it's trained on might be biased. Like with facial recognition having issues.",
      "Facial Recognition Bias": "The AI didn't work well on some people's faces. I think it was because of the data being limited.",
      "Hiring Algorithm Bias": "A company used AI for hiring and it discriminated against women because all the historical hires were men. The AI learned that pattern and replicated it, which is discrimination.",
      "Privacy and Data Protection": "AI collects data from people, which is a privacy concern. Companies should be more transparent.",
      "Accountability in AI": "I don't know, who is responsible?",
      "EU AI Act": "It's some European law about AI. I think it bans all dangerous AI?",
      "UNESCO AI Ethics Recommendations": "I don't remember anything about UNESCO. What did they say?",
      "Job Displacement": "AI is taking people's jobs. Like robots in factories. It's a big problem.",
    },
    expectedScore: {
      "Prompt Engineering Definition": 0.5,
      "Core Elements of a Prompt": 0,
      "Zero-Shot Prompting": 0,
      "Few-Shot Prompting": 0.5,
      "Temperature Parameter": 0,
      "Top-P (Nucleus Sampling)": 0,
      "Top-K Parameter": 0,
      "Structured vs Creative Prompting": 0.5,
      "Prompt Refinement Strategies": 0,
      "Risks in Prompting": 0.5,
      "Why AI Ethics Matters": 0.5,
      "AI Ethics Definition": 0,
      "Bias and Fairness": 0.5,
      "Facial Recognition Bias": 0.5,
      "Hiring Algorithm Bias": 1,
      "Privacy and Data Protection": 0,
      "Accountability in AI": 0,
      "EU AI Act": 0,
      "UNESCO AI Ethics Recommendations": 0,
      "Job Displacement": 0.5,
    },
    expectedClaims: {
      // "writing prompts" ✓, "get good answers" ✓, 2+ components ✗
      "Prompt Engineering Definition": [true, true, false],
      // Role ✗, Task ✓ ("tell it what you want"), Context ✗, Constraints ✗, Format ✗
      "Core Elements of a Prompt": [false, true, false, false, false],
      // All wrong — describes giving examples (opposite of zero-shot)
      "Zero-Shot Prompting": [false, false, false],
      // "some examples" ✓, "understand the pattern" ✓, consistent output ✗
      "Few-Shot Prompting": [true, true, false],
      // All wrong — inverts the relationship
      "Temperature Parameter": [false, false, false, false],
      // All wrong — completely wrong mechanism
      "Top-P (Nucleus Sampling)": [false, false, false],
      // Gave up — all ✗
      "Top-K Parameter": [false, false],
      // "uses templates" ✓, use cases ✗, creative ✗, temperature ✗
      "Structured vs Creative Prompting": [true, false, false, false],
      // All wrong — just "trial and error"
      "Prompt Refinement Strategies": [false, false, false, false],
      // hallucinations ✓, bias ✓, overconfidence ✗
      "Risks in Prompting": [true, true, false],
      // "mistakes affect many people" ✓ (close to scaling), should-vs-can ✗, influences ✗
      "Why AI Ethics Matters": [true, false, false],
      // All wrong — conflates ethics with law
      "AI Ethics Definition": [false, false, false],
      // biased data ✓, example ✓ (facial recognition), solution ✗
      "Bias and Fairness": [true, true, false],
      // training data ✓ ("data being limited"), impact ✗, civil rights ✗
      "Facial Recognition Bias": [true, false, false],
      // historical data ✓, learned pattern ✓, discrimination ✓
      "Hiring Algorithm Bias": [true, true, true],
      // risks ✓ ("privacy concern"), example ✗, solution ✗
      "Privacy and Data Protection": [true, false, false],
      // Gave up — all ✗
      "Accountability in AI": [false, false, false],
      // All wrong
      "EU AI Act": [false, false, false, false],
      // Gave up — all ✗
      "UNESCO AI Ethics Recommendations": [false, false, false],
      // sectors ✓ ("factories"), examples ✓ ("robots in factories"), solutions ✗
      "Job Displacement": [true, true, false],
    },
  },
]
