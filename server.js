import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// === GROQ API endpoint ===
app.post("/api/summary", async (req, res) => {
  try {
    const { columnName, stats, totalRows, usedCount, wholeDataset, dataPreview } = req.body;

    let prompt;
    if (wholeDataset) {
      prompt = `
You are a data storytelling assistant.
Summarize this ENTIRE dataset in 3–6 sentences for a general audience.
Mention any trends or insights from this preview:
${JSON.stringify(dataPreview, null, 2)}
Total rows: ${totalRows}
`;
    } else {
      prompt = `
You are a data storytelling assistant.
Write 3–5 sentences summarizing this numeric column in plain English.
Column: ${columnName}
Total rows: ${totalRows}
Used numeric values: ${usedCount}
Stats: ${JSON.stringify(stats)}
`;
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "allam-2-7b",  // or "llama3-8b" — choose any Groq-supported model
        messages: [
          { role: "system", content: "You describe datasets in friendly, plain-English paragraphs." },
          { role: "user", content: prompt }
        ],
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Groq error:", err);
      return res.status(500).json({ error: "Groq API request failed." });
    }

    const data = await response.json();
    const summary = data.choices?.[0]?.message?.content?.trim() || "No summary.";
    res.json({ summary });
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

app.listen(PORT, () =>
  console.log(`✅ Server running with GROQ on http://localhost:${PORT}`)
);
