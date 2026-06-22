import { Link } from "react-router-dom";

export default function Leaderboard() {
  const players = [
    { rank: 1, name: "CyberNinja", score: 850 },
    { rank: 2, name: "RootHunter", score: 720 },
    { rank: 3, name: "PacketSniffer", score: 650 },
    { rank: 4, name: "ByteBreaker", score: 500 },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-purple-400 mb-8">
          Leaderboard
        </h1>

        <div className="bg-gray-900 rounded-xl overflow-hidden border border-purple-500">
          <table className="w-full">
            <thead className="bg-purple-700">
              <tr>
                <th className="p-4 text-left">Rank</th>
                <th className="p-4 text-left">Player</th>
                <th className="p-4 text-left">Score</th>
              </tr>
            </thead>

            <tbody>
              {players.map((player) => (
                <tr
                  key={player.rank}
                  className="border-t border-gray-700"
                >
                  <td className="p-4">#{player.rank}</td>
                  <td className="p-4">{player.name}</td>
                  <td className="p-4">{player.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Link
          to="/"
          className="inline-block mt-6 px-5 py-2 bg-purple-600 rounded-lg"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}