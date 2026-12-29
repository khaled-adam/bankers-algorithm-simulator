import { useState, useCallback } from 'react'
import './App.css'

// Types
interface Process {
  id: number
  max: number[]
  allocation: number[]
}

interface RequestResult {
  isSafe: boolean
  safeSequence: string | null
  message: string
}

function App() {
  const [numProcesses, setNumProcesses] = useState<number>(4)
  const [numResources, setNumResources] = useState<number>(3)
  const [processes, setProcesses] = useState<Process[]>([])
  const [available, setAvailable] = useState<number[]>([])
  const [resourceNames, setResourceNames] = useState<string[]>([])
  const [requestProcess, setRequestProcess] = useState<number>(0)
  const [requestAmounts, setRequestAmounts] = useState<number[]>([])
  const [requestResult, setRequestResult] = useState<RequestResult | null>(null)
  const [showSafeSequence, setShowSafeSequence] = useState<boolean>(false)
  const [safeSequence, setSafeSequence] = useState<string>('')
  const [isSystemSafe, setIsSystemSafe] = useState<boolean>(true)

  const initializeSystem = useCallback(() => {
    const newProcesses: Process[] = []
    const newAvailable: number[] = []
    const newResourceNames: string[] = []

    for (let i = 0; i < numResources; i++) {
      newResourceNames.push(`R${i + 1}`)
      newAvailable.push(Math.floor(Math.random() * 10) + 5)
    }

    for (let i = 0; i < numProcesses; i++) {
      const max: number[] = []
      const allocation: number[] = []
      for (let j = 0; j < numResources; j++) {
        const alloc = Math.floor(Math.random() * 5) + 1
        const maxVal = alloc + Math.floor(Math.random() * 5) + 1
        allocation.push(alloc)
        max.push(maxVal)
      }
      newProcesses.push({ id: i, max, allocation })
    }

    setProcesses(newProcesses)
    setAvailable(newAvailable)
    setResourceNames(newResourceNames)
    setRequestAmounts(new Array(numResources).fill(0))
    setRequestResult(null)
    setShowSafeSequence(false)
    checkSafety(newProcesses, newAvailable)
  }, [numProcesses, numResources])

  const checkSafety = (procs: Process[], avail: number[]): { isSafe: boolean; sequence: string | null } => {
    const need = procs.map(p => p.max.map((m, i) => m - p.allocation[i]))
    const work = [...avail]
    const finish = procs.map(() => false)
    const sequence: number[] = []

    for (let i = 0; i < procs.length; i++) {
      let found = false
      for (let j = 0; j < procs.length; j++) {
        if (!finish[j]) {
          let canAllocate = true
          for (let k = 0; k < work.length; k++) {
            if (need[j][k] > work[k]) {
              canAllocate = false
              break
            }
          }
          if (canAllocate) {
            for (let k = 0; k < work.length; k++) {
              work[k] += procs[j].allocation[k]
            }
            finish[j] = true
            sequence.push(procs[j].id)
            found = true
            break
          }
        }
      }
      if (!found) break
    }

    const allFinished = finish.every(f => f)
    const seqStr = allFinished ? sequence.map(id => `P${id}`).join(' → ') : null
    setSafeSequence(seqStr ?? 'No safe sequence found')
    setIsSystemSafe(allFinished)
    return { isSafe: allFinished, sequence: seqStr }
  }

  const handleProcessChange = (procId: number, type: 'max' | 'allocation', resIndex: number, value: string) => {
    const newProcesses = [...processes]
    const num = Math.max(0, parseInt(value) || 0)
    newProcesses[procId][type][resIndex] = num

    if (type === 'max') {
      if (num < newProcesses[procId].allocation[resIndex]) {
        return
      }
    }

    setProcesses(newProcesses)
    setRequestResult(null)
  }

  const handleAvailableChange = (resIndex: number, value: string) => {
    const newAvailable = [...available]
    newAvailable[resIndex] = Math.max(0, parseInt(value) || 0)
    setAvailable(newAvailable)
    setRequestResult(null)
  }

  const calculateNeed = (proc: Process): number[] => {
    return proc.max.map((m, i) => m - proc.allocation[i])
  }

  const handleResourceRequest = () => {
    const proc = processes[requestProcess]
    const request = requestAmounts

    // Check if request <= need
    const need = calculateNeed(proc)
    for (let i = 0; i < request.length; i++) {
      if (request[i] > need[i]) {
        setRequestResult({
          isSafe: false,
          safeSequence: null,
          message: `❌ Request denied: Process P${proc.id} requested more than its maximum need.`
        })
        return
      }
    }

    // Check if request <= available
    for (let i = 0; i < request.length; i++) {
      if (request[i] > available[i]) {
        setRequestResult({
          isSafe: false,
          safeSequence: null,
          message: `❌ Request denied: Insufficient available resources.`
        })
        return
      }
    }

    // Pretend to allocate
    const newProcesses = processes.map((p, idx) => {
      if (idx === requestProcess) {
        return {
          ...p,
          allocation: p.allocation.map((a, i) => a + request[i])
        }
      }
      return p
    })

    const newAvailable = available.map((a, i) => a - request[i])

    // Check if new state is safe
    const { isSafe, sequence: newSequence } = checkSafety(newProcesses, newAvailable)

    if (isSafe) {
      setProcesses(newProcesses)
      setAvailable(newAvailable)
      setRequestResult({
        isSafe: true,
        safeSequence: newSequence,
        message: `✅ Request granted! System is in a safe state.`
      })
    } else {
      setRequestResult({
        isSafe: false,
        safeSequence: null,
        message: `❌ Request denied: Would lead to an unsafe state.`
      })
    }
  }

  const handleReset = () => {
    setRequestResult(null)
    setShowSafeSequence(false)
    setRequestAmounts(new Array(numResources).fill(0))
  }

  const handleCheckSafety = () => {
    const { isSafe } = checkSafety(processes, available)
    setShowSafeSequence(true)
    return isSafe
  }

  const totalResources = resourceNames.map((_, i) => {
    const allocated = processes.reduce((sum, p) => sum + p.allocation[i], 0)
    return allocated + available[i]
  })

  return (
    <div className="app">
      <header className="header">
        <h1>🏦 Banker's Algorithm Simulator</h1>
        <p className="subtitle">Deadlock Avoidance Algorithm - Operating Systems</p>
      </header>

      <div className="main-content">
        {/* Configuration Section */}
        <section className="card config-card">
          <h2>⚙️ System Configuration</h2>
          <div className="config-row">
            <div className="config-item">
              <label>Number of Processes:</label>
              <input
                type="number"
                min="1"
                max="10"
                value={numProcesses}
                onChange={(e) => setNumProcesses(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))}
                disabled={processes.length > 0}
              />
            </div>
            <div className="config-item">
              <label>Number of Resources:</label>
              <input
                type="number"
                min="1"
                max="5"
                value={numResources}
                onChange={(e) => setNumResources(Math.max(1, Math.min(5, parseInt(e.target.value) || 1)))}
                disabled={processes.length > 0}
              />
            </div>
            <button className="btn btn-primary" onClick={initializeSystem}>
              🔄 Initialize System
            </button>
          </div>
        </section>

        {processes.length > 0 && (
          <>
            {/* System Status */}
            <section className={`card status-card ${isSystemSafe ? 'safe' : 'unsafe'}`}>
              <h2>📊 System Status</h2>
              <div className="status-indicator">
                <span className={`status-badge ${isSystemSafe ? 'safe' : 'unsafe'}`}>
                  {isSystemSafe ? '✅ SAFE STATE' : '⚠️ UNSAFE STATE'}
                </span>
              </div>
              {showSafeSequence && (
                <div className="safe-sequence">
                  <strong>Safe Sequence:</strong> {safeSequence}
                </div>
              )}
              <button className="btn btn-secondary" onClick={handleCheckSafety}>
                🔍 Check Safety
              </button>
            </section>

            {/* Available Resources */}
            <section className="card">
              <h2>📦 Available Resources</h2>
              <div className="available-row">
                {resourceNames.map((name, i) => (
                  <div key={i} className="resource-item">
                    <label>{name}</label>
                    <input
                      type="number"
                      min="0"
                      value={available[i]}
                      onChange={(e) => handleAvailableChange(i, e.target.value)}
                    />
                    <span className="total">Total: {totalResources[i]}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Process Table */}
            <section className="card table-card">
              <h2>📋 Process Resource Matrix</h2>
              <div className="table-container">
                <table className="resource-table">
                  <thead>
                    <tr>
                      <th>Process</th>
                      <th colSpan={numResources}>Maximum</th>
                      <th colSpan={numResources}>Allocation</th>
                      <th colSpan={numResources}>Need</th>
                    </tr>
                    <tr>
                      <th></th>
                      {resourceNames.map((name, i) => <th key={`max-${i}`}>{name}</th>)}
                      {resourceNames.map((name, i) => <th key={`alloc-${i}`}>{name}</th>)}
                      {resourceNames.map((name, i) => <th key={`need-${i}`}>{name}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {processes.map((proc) => (
                      <tr key={proc.id}>
                        <td className="process-cell">P{proc.id}</td>
                        {proc.max.map((val, i) => (
                          <td key={`max-${proc.id}-${i}`}>
                            <input
                              type="number"
                              min="0"
                              value={val}
                              onChange={(e) => handleProcessChange(proc.id, 'max', i, e.target.value)}
                            />
                          </td>
                        ))}
                        {proc.allocation.map((val, i) => (
                          <td key={`alloc-${proc.id}-${i}`}>
                            <input
                              type="number"
                              min="0"
                              value={val}
                              onChange={(e) => handleProcessChange(proc.id, 'allocation', i, e.target.value)}
                            />
                          </td>
                        ))}
                        {calculateNeed(proc).map((val, i) => (
                          <td key={`need-${proc.id}-${i}`} className="need-cell">{val}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Resource Request */}
            <section className="card request-card">
              <h2>📤 Resource Request</h2>
              <div className="request-form">
                <div className="request-row">
                  <label>Select Process:</label>
                  <select
                    value={requestProcess}
                    onChange={(e) => {
                      setRequestProcess(parseInt(e.target.value))
                      setRequestAmounts(new Array(numResources).fill(0))
                    }}
                  >
                    {processes.map((p) => (
                      <option key={p.id} value={p.id}>P{p.id}</option>
                    ))}
                  </select>
                </div>
                <div className="request-row">
                  <label>Request Amounts:</label>
                  <div className="request-inputs">
                    {resourceNames.map((name, i) => (
                      <div key={i} className="request-item">
                        <span>{name}:</span>
                        <input
                          type="number"
                          min="0"
                          value={requestAmounts[i]}
                          onChange={(e) => {
                            const newAmounts = [...requestAmounts]
                            newAmounts[i] = Math.max(0, parseInt(e.target.value) || 0)
                            setRequestAmounts(newAmounts)
                          }}
                        />
                        <span className="hint">(Avail: {available[i]})</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="request-buttons">
                  <button className="btn btn-primary" onClick={handleResourceRequest}>
                    📥 Submit Request
                  </button>
                  <button className="btn btn-secondary" onClick={handleReset}>
                    🔄 Reset Request
                  </button>
                </div>
              </div>

              {/* Request Result */}
              {requestResult && (
                <div className={`request-result ${requestResult.isSafe ? 'success' : 'error'}`}>
                  <p>{requestResult.message}</p>
                  {requestResult.isSafe && requestResult.safeSequence && (
                    <p className="sequence">
                      <strong>New Safe Sequence:</strong> {requestResult.safeSequence}
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Algorithm Explanation */}
            <section className="card info-card">
              <h2>📚 About the Banker's Algorithm</h2>
              <div className="info-content">
                <p>
                  The <strong>Banker's Algorithm</strong> is a deadlock avoidance algorithm used in operating systems.
                  It ensures that processes can request and be allocated resources without causing a deadlock.
                </p>
                <h3>How it Works:</h3>
                <ol>
                  <li><strong>Maximum Claim:</strong> Each process declares the maximum number of resources it may need.</li>
                  <li><strong>Allocation:</strong> Tracks currently allocated resources to each process.</li>
                  <li><strong>Need:</strong> Calculated as Maximum - Allocation for each process.</li>
                  <li><strong>Available:</strong> Resources currently not allocated to any process.</li>
                  <li><strong>Safety Check:</strong> Before granting a request, the system checks if the new state would be safe.</li>
                </ol>
                <h3>Safe State:</h3>
                <p>
                  A state is <strong>safe</strong> if there exists a sequence of processes such that each process can obtain its maximum resources
                  and complete execution. If no such sequence exists, the system is in an <strong>unsafe state</strong> (potential deadlock).
                </p>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}

export default App
