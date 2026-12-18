---
jupyter:
  jupytext:
    text_representation:
      extension: .md
      format_name: markdown
      format_version: '1.3'
      jupytext_version: 1.19.5
  kernelspec:
    display_name: base
    language: python
    name: python3
---

HIDDEN MARKOV MODEL

```python
# with open('text.txt', 'r') as f:
#     text = f.read()
data = '''Dear Mr. Charles,

I am excited to apply for the Accountant position at Koneko—a company that has been on my radar for some time. As a highly skilled accountant with 
experience working at Credio, I believe I would be an excellent fit for the role. 

Throughout my career, I have developed a strong skill set in financial analysis, budgeting &  forecasting, and report preparation. I led the 
implementation of a new accounting system at Credio, resulting in a 20% increase in efficiency.Additionally, I have experience managing complex 
financial projects and collaborating with cross-functional teams to achieve business goals.

I am motivated to join Koneko because it is an industry leader that significantly commits to innovation. With my experience and skill set, 
including expertise in tax compliance and financial statement analysis, I believe I can offer valuable contributions to your team. Furthermore,
Koneko's focus on sustainability aligns with my personal values, making me even more enthusiastic about the opportunity to work with your organization.

I would welcome the opportunity to discuss how my skills and experience could further contribute to Koneko's success.. Please let me know if any other 
information is required from me or if we can schedule a meeting at your convenience. 

Sincerely,
Carin McDonald





Dear Ms. Ortiz,

As a highly skilled Accountant, I read your posting for a new Accountant with interest. My experience aligns well with the qualifications you are seeking at Ortiz and Miller Accounting, in particular my role as Senior Accountant, and I am certain I would make a valuable addition to your organization.
With more than 10 years’ experience as an Accountant, I am adept in budget forecasting, variance analysis, and reporting. Moreover, while my on-the-job experience has afforded me a well-rounded skill set, including first-rate organizational and communication skills, I excel at:
Streamlining processes for improved efficiency and reduced waste.
Project future trends with proficient and proactive analysis.
Resolving discrepancies promptly and developing ways to prevent future issues.
Preparing for audits and working directly with auditors to facilitate process.

In addition to my experience and personal qualities, I have a solid educational foundation and a passion for accounting. I am extremely enthusiastic about Ortiz and Miller’s focus on corporate efficiency and would welcome the opportunity to contribute to your continued growth.
Please review my attached resume for additional details regarding my expertise and career achievements. I will follow up to request an appointment to discuss how my experience and background meets your needs.
Thank you for your time and consideration.

Sincerely,
Ethan Brown





Dear Mr. Bob Gray,

As a longtime customer of Lansing’s peerless cloud offerings, I was excited to see the opening for a senior accounting manager. With my experience as an award-winning tax accountant for APC, I know I can use my skill set and knowledge to become a valuable member of the Lansing finance department and team.

In my current position with APC, I’ve had many responsibilities and achievements that would serve me well as the senior accounting manager at Lansing. APC offers similar services available to their clients, and this would make it a much shorter learning curve than usual. On top of that, my cost reduction projects there have always been successful winners, and I’m sure that I could garner similar results at Lansing.

Obtaining the senior accounting manager position at Lansing would be a dream come true. I’ve long been an admirer of your products, and there’s no company that I’d rather work for. I know, should I be honored with being given this position, I’d be the envy of my peers!

I would welcome the chance to discuss your current finance and accounting objectives and show you how my successes at APC can translate into cost savings at Lansing.

Sincerely,
Bob Gray


'''
```

```python
#HMM
import pandas as pd
import numpy as np
import nltk
import string
import matplotlib.pyplot as plt
from nltk.corpus import stopwords
from nltk import word_tokenize
from gensim.models import Word2Vec as w2v
from sklearn.decomposition import PCA
import re
```

```python
PATH = 'D:/SEM6/01NLP/PROJECT/NLP2.txt'

lines = []

with open(PATH, 'r') as f:
    for l in f:
        lines.append(l)
```

```python
lines = []

for word in data.split():
    lines.append(word)
    
print(lines)
```

```python
# Remove all non-alphanumeric characters
data = re.sub(r'[^a-zA-Z0-9\s]', '', data)

# Convert all characters to lowercase
data = data.lower()

# Split the text into words
words = data.split()

# Create a list of all unique words
vocab = list(set(words))

# Create a dictionary to store the word counts
word_count = {word: words.count(word) for word in vocab}

# Create a dictionary to store the transition counts
trans_count = {word: {word2: 0 for word2 in vocab} for word in vocab}

# Update the transition counts
for i in range(len(words)-1):
    trans_count[words[i]][words[i+1]] += 1

# Convert the transition counts to probabilities
for word in trans_count:
    total = sum(trans_count[word].values())
    for word2 in trans_count[word]:
        trans_count[word][word2]/=total
```

```python
# Create a matrix to store the transition probabilities
n = len(vocab)
P = np.zeros((n, n))

# Fill in the matrix with the transition probabilities
for i in range(n):
    for j in range(n):
        P[i,j] = trans_count[vocab[i]][vocab[j]]

# Normalize the rows of the matrix
for i in range(n):
    P[i,:]/=sum(P[i,:])
```

```python
# Choose a random starting word
# current_word = np.random.choice(vocab)
current_word = 'i'

# Generate the new text
new_text = current_word
for i in range(2):
    # Choose the next word based on the current word's probabilities
    current_probs = P[vocab.index(current_word),:]
    next_word_index = np.random.choice(n, p=current_probs)
    next_word = vocab[next_word_index]

    # Add the next word to the new text
    new_text += ' ' + next_word

    # Update the current word
    current_word = next_word

# Print the new text
print(new_text)
```
