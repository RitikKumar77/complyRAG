import os
from dotenv import load_dotenv  # pyrefly: ignore[missing-import]
from groq import Groq  # pyrefly: ignore[missing-import]

# Load environment variables from .env file
load_dotenv()

# Use the environment variable from .env
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

def generate_report(prompt: str) -> str:
    """
    Takes a prepared prompt and asks the Groq LLM to generate a compliance report.
    """
    try:
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a senior compliance officer. Review the provided internal policies and user query, and provide a clear, structured compliance report identifying any gaps."
                },
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            # Using the new model we updated to earlier!
            model="llama-3.3-70b-versatile",
            temperature=0.2, # Keep it low for more factual/analytical answers
        )
        return chat_completion.choices[0].message.content
    except Exception as e:
        return f"Error generating report from Groq: {str(e)}"

# This block allows you to still test `python llm.py` manually in the terminal
if __name__ == "__main__":
    test_prompt = "Document B says 'Bank servers need AES-256 for data at rest'. The new query is 'Does the bank use top level security?'. Does it comply?"
    print("Testing generate_report...\n")
    print(generate_report(test_prompt))