import pandas as pd
from prophet import Prophet
from app.utils.logger import logger

class ProphetService:
    def __init__(self):
        self.is_active = False

    def activate(self):
        """Activates the Prophet service on server start."""
        self.is_active = True
        logger.info("Prophet Service activated on server startup.")

    def run_prediction(self, data: list, periods: int, time_unit: str = 'days') -> list:
        """
        Runs a Prophet model for future prediction on the extracted dataset.
        Assumes the data is a list of dicts. We try to automatically identify
        a date column and a numeric value column.
        """
        if not self.is_active:
            logger.warning("Prophet service is not active.")
            return []

        if not data or len(data) < 2:
            logger.warning("Not enough data for Prophet prediction.")
            return []

        try:
            df = pd.DataFrame(data)
            
            # Autodetect date column and value column
            date_col = None
            val_col = None
            
            # Simple heuristic: first datetime/object column resembling date is date_col
            # first numeric column is val_col
            logger.info(f"Prophet DataFrame columns/dtypes:\n{df.dtypes}")
            logger.info(f"Prophet DataFrame sample:\n{df.head(2)}")
            for col in df.columns:
                if pd.api.types.is_numeric_dtype(df[col]) and not val_col:
                    val_col = col
                elif pd.api.types.is_datetime64_any_dtype(df[col]) and not date_col:
                    date_col = col
                elif not date_col and (pd.api.types.is_object_dtype(df[col]) or pd.api.types.is_string_dtype(df[col])):
                    # attempt to parse to date to check
                    converted = pd.to_datetime(df[col], errors='coerce')
                    if not converted.isna().all():
                        date_col = col
                
                if date_col and val_col:
                    break
            
            logger.info(f"Prophet column auto-detect: date_col={date_col}, val_col={val_col}")
            
            if not date_col or not val_col:
                logger.warning("Could not auto-detect date or value columns for Prophet.")
                return []
                
            # Rename for Prophet
            prophet_df = df[[date_col, val_col]].rename(columns={date_col: 'ds', val_col: 'y'})
            prophet_df['ds'] = pd.to_datetime(prophet_df['ds'], errors='coerce')
            prophet_df = prophet_df.dropna()
            
            if len(prophet_df) < 2:
                logger.warning("Not enough valid date records for Prophet.")
                return []

            # Initialize and fit
            m = Prophet()
            m.fit(prophet_df)
            
            # Create future dataframe
            freq_map = {
                'days': 'D', 'days': 'D', 'months': 'ME', 'years': 'YE',
                'weeks': 'W', 'hours': 'H', 'minutes': 'T'
            }
            freq = freq_map.get(time_unit.lower(), 'D')
            
            future = m.make_future_dataframe(periods=periods, freq=freq)
            forecast = m.predict(future)
            
            # Only return the future predicted dates (after the max date in the original)
            max_date = prophet_df['ds'].max()
            future_predictions = forecast[forecast['ds'] > max_date][['ds', 'yhat', 'yhat_lower', 'yhat_upper']]
            
            # Convert back to standard list of dicts with original column names (plus bounds)
            future_predictions = future_predictions.rename(columns={
                'ds': date_col,
                'yhat': val_col,
                'yhat_lower': f"{val_col}_lower_bound",
                'yhat_upper': f"{val_col}_upper_bound"
            })
            
            # Convert timestamp to string
            future_predictions[date_col] = future_predictions[date_col].dt.strftime('%Y-%m-%d')
            
            return future_predictions.to_dict(orient='records')
            
        except Exception as e:
            logger.error(f"Error running Prophet prediction: {e}")
            return []

# Singleton instance
prophet_service = ProphetService()
