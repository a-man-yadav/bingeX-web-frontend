import WatchedHistoryView from '../components/WatchedHistoryView';

const AllWatchedMovies = () => (
  <WatchedHistoryView
    mediaType="movie"
    title="All Watched Movies"
    emptyMessage="You haven't marked any movies as watched yet."
  />
);

export default AllWatchedMovies; 
