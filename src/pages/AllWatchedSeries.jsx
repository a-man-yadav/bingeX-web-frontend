import WatchedHistoryView from '../components/WatchedHistoryView';

const AllWatchedSeries = () => (
  <WatchedHistoryView
    mediaType="tv"
    title="All Watched Series"
    emptyMessage="You haven't tracked any series episodes yet."
  />
);

export default AllWatchedSeries;
