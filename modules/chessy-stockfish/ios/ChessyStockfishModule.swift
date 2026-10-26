import ExpoModulesCore

struct AnalysisRequest: Record {
  @Field var requestId: String = ""
  @Field var moves: [String] = []
  @Field var nodes: Int = 100_000
  @Field var multiPV: Int = 3
}

public class ChessyStockfishModule: Module {
  private let bridge: StockfishBridge = {
    let resources = Bundle(for: ChessyStockfishModule.self)
      .url(forResource: "ChessyStockfishResources", withExtension: "bundle")

    let bundle = resources.flatMap { Bundle(url: $0) }

    let network = bundle?.path(forResource: "nn-1a298aa575a0", ofType: "nnue") ?? ""

    return StockfishBridge(networkPath: network)
  }()

  public func definition() -> ModuleDefinition {
    Name("ChessyStockfish")

    AsyncFunction("prepare") { (promise: Promise) in
      self.bridge.prepare { info, error in
        if let error {
          promise.reject(error)
          return
        }

        promise.resolve(info)
      }
    }

    AsyncFunction("analyze") { (request: AnalysisRequest, promise: Promise) in
      self.bridge.analyze(withRequestId: request.requestId, moves: request.moves, nodes: request.nodes, multiPV: request.multiPV) { result, error in
        if let error {
          promise.reject(error)
          return
        }

        guard let result else {
          promise.resolve(nil)
          return
        }

        promise.resolve([
          "requestId": result.requestId,
          "bestMove": result.bestMove,
          "lines": result.lines.map { line in
            [
              "rank": line.rank,
              "pv": line.pv,
              "score": ["unit": line.scoreUnit, "value": line.scoreValue, "bound": line.bound],
              "depth": line.depth,
              "nodes": line.nodes
            ] as [String: Any]
          },
          "rootFen": result.rootFen
        ] as [String: Any])
      }
    }

    AsyncFunction("cancel") { (requestId: String) in
      self.bridge.cancel(withRequestId: requestId)
    }

    AsyncFunction("dispose") { (promise: Promise) in
      self.bridge.dispose {
        promise.resolve(nil)
      }
    }

    OnAppEntersBackground {
      self.bridge.dispose {}
    }

    OnDestroy {
      self.bridge.dispose {}
    }
  }
}
