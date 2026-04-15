import sys
import json
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.cluster import KMeans

def recommend():
    try:
        # Read input from stdin
        input_data = sys.stdin.read()
        if not input_data:
            return
        
        data = json.loads(input_data)
        current_user_id = data['currentUserId']
        users = data['users']
        
        if not users:
            print(json.dumps([]))
            return

        # Prepare DataFrame
        df = pd.DataFrame(users)
        
        # 1. Content-Based Filtering (TF-IDF)
        # Combine skills and primarySkill into a single text features
        df['features'] = df.apply(lambda x: ' '.join(x['skills']) + ' ' + (x['primarySkill'] or ''), axis=1)
        
        vectorizer = TfidfVectorizer(stop_words='english')
        tfidf_matrix = vectorizer.fit_transform(df['features'])
        
        # Find index of current user
        try:
            current_user_idx = df[df['id'] == current_user_id].index[0]
        except IndexError:
            # If current user not in users list (shouldn't happen if we pass it), 
            # we return empty or simple list.
            print(json.dumps([]))
            return
            
        content_similarities = cosine_similarity(tfidf_matrix[current_user_idx], tfidf_matrix).flatten()
        df['content_score'] = content_similarities

        # 2. Collaborative Filtering (User-Based on Teams)
        # Create user-team associations
        # We'll build a simplified user-team matrix
        all_teams = set()
        for teams in df['teams']:
            for t in teams:
                all_teams.add(t)
        
        team_list = list(all_teams)
        user_team_matrix = np.zeros((len(df), len(team_list)))
        
        for i, row in df.iterrows():
            for t in row['teams']:
                if t in team_list:
                    user_team_matrix[i, team_list.index(t)] = 1
        
        if len(team_list) > 0:
            collaborative_similarities = cosine_similarity(user_team_matrix[current_user_idx:current_user_idx+1], user_team_matrix).flatten()
        else:
            collaborative_similarities = np.zeros(len(df))
            
        df['collaborative_score'] = collaborative_similarities

        # 3. Clustering (K-Means)
        num_clusters = min(5, len(df))
        if num_clusters > 1:
            kmeans = KMeans(n_clusters=num_clusters, random_state=42, n_init='auto')
            df['cluster'] = kmeans.fit_predict(tfidf_matrix)
            
            # Cluster score: diversity factor
            # Users in the SAME cluster are very similar (content-wise)
            # Users in DIFFERENT clusters provide diversity.
            # The User requested "Combine scores from ... Cluster diversity".
            # We'll give a score based on whether the user is in a "good" cluster.
            # To strictly follow "ensure diversity", we might want to favor different clusters 
            # OR just use the cluster ID as a grouping mechanism.
            # Let's define cluster_score as 1 if in a different cluster (diversity) or 0.5 if same?
            # Actually, usually cluster score in hybrid means "member of a cluster that target user is likely to interact with".
            # Let's say: Cluster Score = 1 - (is in same cluster as current user) 
            # to favor DIVERSITY as requested.
            current_cluster = df.loc[current_user_idx, 'cluster']
            df['cluster_score'] = df['cluster'].apply(lambda x: 1 if x != current_cluster else 0.5)
        else:
            df['cluster_score'] = 1.0

        # 4. Hybrid Recommendation
        # Final Score = (0.5 * content_score) + (0.3 * collaborative_score) + (0.2 * cluster_score)
        df['final_score'] = (0.5 * df['content_score']) + \
                           (0.3 * df['collaborative_score']) + \
                           (0.2 * df['cluster_score'])

        # Filter out the current user
        results = df[df['id'] != current_user_id].copy()
        
        # Sort by final score
        results = results.sort_values(by='final_score', ascending=False)
        
        # Convert to list of dicts for output
        output = results[['id', 'final_score', 'content_score', 'collaborative_score', 'cluster_score']].to_dict(orient='records')
        print(json.dumps(output))

    except Exception as e:
        # Output error as JSON
        print(json.dumps({"error": str(e)}), file=sys.stderr)

if __name__ == "__main__":
    recommend()
