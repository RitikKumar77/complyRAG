def create_rag_prompt(retrieved_docs, user_query):
    # Combine retrieved document texts into one block
    context = "\n\n---\n\n".join(retrieved_docs)
    
    prompt = f"""You are a senior enterprise compliance officer.
    
Based on the following internal policies:
{context}

Please evaluate this new regulatory requirement:
"{user_query}"

Provide a structured compliance report:
1. STATUS: Does the internal policy match the regulation fully, partially, or not at all?
2. FINDINGS: What are the gaps?
3. ACTION REQUIRED: What exact policy changes need to be made?
"""
    return prompt

# Run this to test manually: python rag_chain.py
if __name__ == "__main__":
    mock_docs = ["Bank servers need AES-256 for data at rest."]
    mock_query = "Customer data must be encrypted with AES-256 across all pipelines."
    print(create_rag_prompt(mock_docs, mock_query))