import pandas as pd
from sqlalchemy import create_engine
from sklearn.ensemble import IsolationForest
from sqlalchemy import create_engine

USER = "postgres.sndynnioudgvrsdihyij"
PASSWORD = "Password"
HOST = "aws-0-ap-south-1.pooler.supabase.com"
PORT = "6543"
DBNAME = "postgres"

DATABASE_URL = f"postgresql+psycopg2://{USER}:{PASSWORD}@{HOST}:{PORT}/{DBNAME}"

engine = create_engine(DATABASE_URL)


# -----------------------------
# ISOLATION FOREST MODEL
# -----------------------------

def run_isolation_forest():

    print("Building feature matrix...")

    query = """
        SELECT 
            id,
            ward_name,
            elevation_min,
            elevation_mean,
            elevation_std,
            rainfall,
            drain_density,
        FROM delhi_wards
    """

    features_df = pd.read_sql(query, engine)

    print("Data loaded")
    print(features_df.head())

    # -----------------------------
    # Feature selection
    # -----------------------------

    feature_cols = [
        "elevation_min",
        "elevation_mean",
        "elevation_std",
        "rainfall",
        "drain_density",
    ]

    X = features_df[feature_cols].fillna(0)

    # -----------------------------
    # Scaling
    # -----------------------------

    scaler = RobustScaler()
    X_scaled = scaler.fit_transform(X)

    # -----------------------------
    # Isolation Forest
    # -----------------------------

    print("Training Isolation Forest...")

    model = IsolationForest(
        n_estimators=200,
        contamination=0.1,
        random_state=42
    )

    model.fit(X_scaled)

    anomaly_scores = model.decision_function(X_scaled)

    features_df["anomaly_score"] = anomaly_scores

    # -----------------------------
    # Risk tiers
    # -----------------------------

    def assign_risk(score):

        if score < -0.1:
            return "High"

        elif score < 0.1:
            return "Medium"

        else:
            return "Low"

    features_df["risk_tier"] = features_df["anomaly_score"].apply(assign_risk)

    print("\nRisk Distribution:")
    print(features_df["risk_tier"].value_counts())

    # -----------------------------
    # Save to Supabase
    # -----------------------------

    output_df = features_df.rename(columns={"id": "ward_id"})[
        ["ward_id", "anomaly_score", "risk_tier"]
    ]

    output_df.to_sql(
        "flood_risk",
        engine,
        if_exists="append",
        index=False
    )

    print("\nRisk scores saved to Supabase!")

    return features_df


# -----------------------------
# RUN MODEL
# -----------------------------

if __name__ == "__main__":

    result = run_isolation_forest()

    print("\nDone!")